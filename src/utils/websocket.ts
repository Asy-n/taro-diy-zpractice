import Taro from '@tarojs/taro';

type WebSocketCallback = (res: any) => void;

export default class useWebSocket {
    private socketTask: Taro.SocketTask | WebSocket | null = null;
    private url: string;
    private retryCount: number = 0;
    private maxRetryCount: number = 5;
    private retryTimer: NodeJS.Timeout | null = null;
    private pingTimer: NodeJS.Timeout | null = null;
    private isManualClose: boolean = false;
    private heartbeatInterval: number = 30000;
    private isH5: boolean = process.env.TARO_ENV === 'h5'; // 环境判断

    // 回调函数
    private onOpenCallback?: WebSocketCallback;
    private onMessageCallback?: WebSocketCallback;
    private onErrorCallback?: WebSocketCallback;
    private onCloseCallback?: WebSocketCallback;

    constructor(url: string, options?: {
        maxRetryCount?: number,
        heartbeatInterval?: number,
        onOpenCallback?: WebSocketCallback,
        onMessageCallback?: WebSocketCallback,
        onErrorCallback?: WebSocketCallback,
        onCloseCallback?: WebSocketCallback,

    }) {
        this.url = url;
        this.maxRetryCount = options?.maxRetryCount || 5;
        this.heartbeatInterval = options?.heartbeatInterval || 30000;
        this.onOpenCallback = options?.onOpenCallback;
        this.onMessageCallback = options?.onMessageCallback;
        this.onErrorCallback = options?.onErrorCallback;
        this.onCloseCallback = options?.onCloseCallback;

    }

    // 初始化连接
    async connect() {
        this.isManualClose = false;
        this.retryCount = 0;

        if (this.isH5) {
            // H5 环境使用原生 WebSocket
            this._connectH5();
        } else {
            // 小程序环境使用 Taro.connectSocket
            const socket = await Taro.connectSocket({
                url: this.url,
                success: (task) => {
                    console.log('WebSocket 连接成功', task);
                },
                fail: (err) => {
                    console.error('WebSocket 连接失败', err);
                    this._handleReconnect();
                },
            });
            this.socketTask = socket as Taro.SocketTask;
            this._setupListeners();
        }
    }

    // H5 环境连接逻辑
    private _connectH5() {
        try {
            this.socketTask = new WebSocket(this.url);
            this._setupH5Listeners();
        } catch (err) {
            console.error('H5 WebSocket 初始化失败', err);
            this._handleReconnect();
        }
    }

    // H5 环境事件监听
    private _setupH5Listeners() {
        if (!this.socketTask || !(this.socketTask instanceof WebSocket)) return;

        const ws = this.socketTask;

        ws.onopen = (event) => {
            console.log('H5 WebSocket 已打开', event);
            this.retryCount = 0;
            this._startHeartbeat();
            this.onOpenCallback?.(event);
        };

        ws.onmessage = (event) => {
            console.log('H5 收到消息:', event.data);
            const content = JSON.parse(event.data);
            if (content.type === 'heartbeat') {
                return
            }
            this.onMessageCallback?.(content);
        };

        ws.onerror = (event) => {
            console.error('H5 WebSocket 错误:', event);
            this.onErrorCallback?.(event);
            this._handleReconnect();
        };

        ws.onclose = (event) => {
            console.log('H5 WebSocket 已关闭', event);
            this._clearHeartbeat();
            this.onCloseCallback?.(event);

            if (!this.isManualClose) {
                this._handleReconnect();
            }
        };
    }

    // 设置所有事件监听（小程序）
    private _setupListeners() {
        if (!this.socketTask || this.isH5) return;

        const task = this.socketTask as Taro.SocketTask;

        task.onOpen((res) => {
            console.log('小程序 WebSocket 已打开', res);
            this.retryCount = 0;
            this._startHeartbeat();
            this.onOpenCallback?.(res);
        });

        task.onMessage((res) => {
            console.log('收到消息:', res.data);
            // console.log('小程序收到消息:', res.data);
            const content = JSON.parse(res.data);
            if (content.type === 'heartbeat') {
                return
            }
            this.onMessageCallback?.(content);
        });

        task.onError((err) => {
            console.error('小程序 WebSocket 错误:', err);
            this.onErrorCallback?.(err);
            this._handleReconnect();
        });

        task.onClose((res) => {
            console.log('小程序 WebSocket 已关闭', res);
            this._clearHeartbeat();
            this.onCloseCallback?.(res);

            if (!this.isManualClose) {
                this._handleReconnect();
            }
        });
    }

    // 处理重连逻辑
    private _handleReconnect() {
        this._clearHeartbeat();

        if (this.retryCount >= this.maxRetryCount) {
            console.error(`已达到最大重试次数 ${this.maxRetryCount}，停止重连`);
            return;
        }

        this.retryCount++;
        const delay = Math.min(1000 * Math.pow(2, this.retryCount), 10000);

        console.log(`第 ${this.retryCount} 次重连，${delay}ms 后尝试...`);

        this.retryTimer = setTimeout(() => {
            this.connect();
        }, delay);
    }

    // 开始心跳检测
    private _startHeartbeat() {
        this._clearHeartbeat();
        this.pingTimer = setInterval(() => {
            if (!this.socketTask) return;

            // H5 和小程序的状态判断
            const isReady = this.isH5
                ? (this.socketTask as WebSocket).readyState === WebSocket.OPEN
                : (this.socketTask as Taro.SocketTask).readyState === 1; // 1 = OPEN

            if (isReady) {
                this.send(JSON.stringify({ type: 'heartbeat', data: 'ping' }));
            } else {
                this._clearHeartbeat();
            }
        }, this.heartbeatInterval);
    }

    // 清除心跳检测
    private _clearHeartbeat() {
        if (this.pingTimer) {
            clearInterval(this.pingTimer);
            this.pingTimer = null;
        }
    }

    // 发送消息（兼容 H5/小程序）
    send(data: string | object) {
        if (!this.socketTask) {
            console.error('WebSocket 未连接');
            return;
        }

        const payload = typeof data === 'string' ? data : JSON.stringify(data);
        console.log('发送消息:', payload);
        if (this.isH5) {
            (this.socketTask as WebSocket).send(payload);
        } else {
            (this.socketTask as Taro.SocketTask).send({ data: payload });
        }
    }

    // 关闭连接
    close() {
        this.isManualClose = true;
        this._clearHeartbeat();
        if (this.retryTimer) {
            clearTimeout(this.retryTimer);
            this.retryTimer = null;
        }

        if (this.socketTask) {
            if (this.isH5) {
                (this.socketTask as WebSocket).close();
            } else {
                (this.socketTask as Taro.SocketTask).close({});
            }
        }
    }

    // 注册回调方法（链式调用）
    onOpen(callback: WebSocketCallback) {
        this.onOpenCallback = callback;
        return this;
    }

    onMessage(callback: WebSocketCallback) {
        this.onMessageCallback = callback;
        return this;
    }

    onError(callback: WebSocketCallback) {
        this.onErrorCallback = callback;
        return this;
    }

    onClose(callback: WebSocketCallback) {
        this.onCloseCallback = callback;
        return this;
    }
}