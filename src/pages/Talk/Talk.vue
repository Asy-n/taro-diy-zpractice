<template>
    <view :class="styles.talk">
        <view :class="styles.talkTop" @tap="checkWxAccount">
            <view :class="styles.talkTopTitle">
                聊天
            </view>
        </view>
        <scroll-view :class="styles.talkScroll" :scroll-y="true" :scroll-top="scrollTop" :scroll-with-animation="true"
            @scrolltoupper="loadHistory" :upper-threshold="50"
            :scroll-into-view="ScrollIntoViewId">
            <!-- 加载更多提示 -->
            <view :class="styles.loadingMore" v-if="isLoading">
                <text>加载中...</text>
            </view>

            <!-- 历史消息 -->
            <TalkMsg v-for="(item, index) in historyMsgList" :key="`history-${index}`" :msg="item.msg" :type="item.type"
                :time="item.time.toString()"></TalkMsg>

            <!-- 新消息 -->
            <TalkMsg v-for="(item, index) in newMsgList" :key="`new-${index}`" :msg="item.msg" :type="item.type"
                :time="item.time.toString()"></TalkMsg>
        </scroll-view>
        <view :class="styles.talkBottom">
            <input ref="talkInput" type="text" v-model="msg" placeholder="请输入内容" :class="styles.talkInputText"></input>
            <view :class="styles.talkInputBtn" @tap="sendMsg()">发送</view>
        </view>
    </view>
</template>
<script setup lang="ts">
import styles from './Talk.module.scss'
import useWebSocket from '@/utils/websocket'
import { useRouter, useDidShow, useDidHide } from '@tarojs/taro'
import TalkMsg from './components/TalkMsg.vue'


import { ref, nextTick } from 'vue'

const curUserId = ref<string | null>(null)
const receiverId = ref<string | null>(null)
const ws = ref<useWebSocket | null>(null)
const msg = ref<string>('')
const historyMsgList = ref<{ msg: string, type: number, time: string }[]>([])
const newMsgList = ref<{ msg: string, type: number, time: string }[]>([])
const scrollTop = ref<number>(0)
const isLoading = ref<boolean>(false)
const isH5 = process.env.TARO_ENV === 'h5'
const talkInput = ref()
const ScrollIntoViewId = ref('')
const getUserId = () => {
    const params = useRouter().params
    return params.id || null
}
const getReceiverId = () => {
    const params = useRouter().params
    return params.receiverId || null
}
const init = () => {
    curUserId.value = getUserId()
    receiverId.value = getReceiverId()

    if (curUserId.value && receiverId.value) {
        const url = `ws://localhost:3000/ws?clientId=${curUserId.value}&receivedId=${receiverId.value}`
        ws.value = new useWebSocket(url, {
            onMessageCallback: getMsg
        })
        ws.value.connect()

    }
}
const sendMsg = () => {
    const trimMsg = msg.value
    console.log('trimMsg', trimMsg)
    if (ws.value && trimMsg) {
        ws.value.send({
            type: 'text',
            content: trimMsg,
            time: Date.now(),
            senderId: curUserId.value,
            receivedId: receiverId.value
        })
        newMsgList.value.push({
            msg: trimMsg,
            type: 0,
            time: Date.now().toString(),
        })

        // 清空输入框
        !isH5 && (msg.value = '')

        // 滚动到底部
        nextTick(() => {
            scrollToBottom()
        })
    }
}
const checkWxAccount = () => { 
        if (ws.value) {
        ws.value.send({
            type: 'tip',
            content: '查看了微信',
            time: Date.now(),
            senderId: curUserId.value,
            receivedId: receiverId.value
        })
        newMsgList.value.push({
            msg: '查看了微信',
            type: 2,
            time: Date.now().toString(),
        })

        // 清空输入框
        !isH5 && (msg.value = '')

        // 滚动到底部
        nextTick(() => {
            scrollToBottom()
        })
    }
}
const getMsg = (data) => {
    console.log('getMsg', data)
    if (data?.content) {
        const allContent = JSON.parse(data?.content)
        console.log('allContent.type ', allContent.type )
        newMsgList.value.push({
            msg: allContent.content,
            type: allContent.type !== 'tip' ? 1 : 2,
            time: allContent.time
        })
        // 收到消息后滚动到底部
        nextTick(() => {
            scrollToBottom()
        })
    }
}

// 加载历史消息
const loadHistory = async () => {
    console.log('loadHistory触顶部')
    if (isLoading.value) return

    isLoading.value = true
    try {
        // 模拟加载历史消息的API调用
        // 这里应该调用你的后端API
        const mockHistory = [
            { msg: '历史消息1', type: 1, time: Date.now() - 10000 },
            { msg: '历史消息2', type: 0, time: Date.now() - 20000 },
            {
                msg: `历史消息3多轻量 IM​​：单数组足够（消息少、无历史加载）。
​​生产级 IM​​：双数组 + 虚拟列表 + 分片加载（消息量大、体验要求高）。
            关键原则​​：根据消息量、性能需求和用户体验选择结构，优先避免全量渲染。`, type: 1, time: Date.now() - 30000 },
            { msg: '历史消息4', type: 0, time: Date.now() - 40000 },
            { msg: '历史消息5', type: 1, time: Date.now() - 50000 },
            { msg: '历史消息6', type: 0, time: Date.now() - 60000 }
        ]

        // 将历史消息添加到历史数组的开头
        historyMsgList.value.unshift(...mockHistory.map(item => ({
            ...item,
            time: item.time.toString()
        })))

        // 保持滚动位置
        // nextTick(() => {
        //     // 计算需要滚动的距离来保持用户当前查看的位置
        //     const scrollViewHeight = 400 // 这个值需要动态获取
        //     scrollTop.value = scrollViewHeight
        // })

    } catch (error) {
        console.error('加载历史消息失败:', error)
    } finally {
        isLoading.value = false
    }
}

// 滚动到底部
const scrollToBottom = () => {
    // 计算总高度并滚动到底部
    const totalHeight = (historyMsgList.value.length + newMsgList.value.length) * 120 // 估算每条消息高度
    scrollTop.value = totalHeight + 1000 // 加一些额外距离确保滚动到底部
}

loadHistory()
useDidShow(() => {
    console.log('didShow')
    ws.value?.close()
    init()
})
useDidHide(() => {
    ws.value?.close()
})

</script>