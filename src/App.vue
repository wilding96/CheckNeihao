<script setup lang="ts">
import { onLaunch, onShow, onHide } from '@dcloudio/uni-app'

onLaunch(() => {
  console.log('App Launch')
  // #ifdef MP-WEIXIN
  wx.cloud.init({
    env: 'neihao-1-d2g9o2uhpf8b734cb',
    traceUser: true,
  })
  // #endif
})
onShow(() => {
  console.log('App Show')
})
onHide(() => {
  console.log('App Hide')
})
</script>

<style>
/*每个页面公共css */
</style>
