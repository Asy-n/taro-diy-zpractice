<template>
    <view :class="[styles.talkMsgContainer]">
        <!-- 个人 -->
        <view :class="[styles.talkMsgSelf]" v-if="type === 0">

            <view :class="[styles.talkMsgSelfText]">我：{{ msg }}</view>
            <view :class="[styles.talkMsgSelfImg]"></view>
        </view>
        <!-- 对方 -->
        <view :class="[styles.talkMsgOther]" v-if="type === 1">
            <view :class="[styles.talkMsgOtherImg]"></view>
            <view :class="[styles.talkMsgOtherText]">对方：{{ msg }}</view>
        </view>

        <!-- 其他操作通知 -->
        <view :class="[styles.talkMsgOtherNotice]" v-if="type === 2">{{ msg }}</view>
    </view>
</template>
<script setup lang="ts">
import styles from './TalkMsg.module.scss'
defineProps<{
    type: number,
    msg: string,
    time: string
}>()
</script>
