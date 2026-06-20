import { createApp } from 'vue'
import App from './App.vue'
import './style.css'

// 导入游戏状态管理器
import gameStateManager from './store/GameState'

const app = createApp(App)

// 提供游戏状态管理器给所有组件
app.provide('gameStateManager', gameStateManager)

app.mount('#app')

// 监听页面卸载事件
window.addEventListener('beforeunload', (event) => {
  // 执行自动保存
  gameStateManager.autoSave()
  
  // 清理资源
  gameStateManager.cleanup()
})

// 监听页面可见性变化
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    // 页面隐藏时执行保存
    gameStateManager.autoSave()
  }
})

console.log('🌱 基因花园游戏已启动！')
console.log('📊 游戏状态管理器已初始化')
