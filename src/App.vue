<template>
  <div id="app" class="app-container">
    <!-- 顶部状态栏 -->
    <header class="app-header">
      <div class="header-left">
        <h1 class="app-title">🌱 基因花园</h1>
        <div class="game-info">
          <span class="info-item">第 {{ gameState.dayCount }} 天</span>
          <span class="info-item season-{{ gameState.season || 'spring' }}">
            {{ seasonName(gameState.season || 'spring') }}
          </span>
          <span class="info-item">生态平衡: {{ (gameState.ecologicalBalance || 1.0).toFixed(1) }}</span>
        </div>
      </div>
      <div class="header-right">
        <button @click="showSaveManager = true" class="icon-btn">💾</button>
        <button @click="showAchievementDisplay = true" class="icon-btn">🏆</button>
        <button @click="showSeasonDisplay = true" class="icon-btn">🍂</button>
        <button @click="showSettings = true" class="icon-btn">⚙️</button>
      </div>
    </header>

    <!-- 主要内容区域 -->
    <main class="main-content">
      <!-- 中央花园区域 -->
      <section class="garden-area">
        <div class="garden-header">
          <h2>我的花园</h2>
          <div class="garden-controls">
            <button @click="endDay" class="end-day-btn">结束一天</button>
            <button @click="showPedigree = true" class="pedigree-btn">谱系树</button>
          </div>
        </div>
        <div class="garden-grid">
          <div 
            class="garden-plot" 
            v-for="(plot, index) in (gameState.garden || [])" 
            :key="index"
            :class="{
              'has-plant': plot.plant,
              'watered': plot.watered,
              'fertilized': plot.fertilized,
              'has-pest': plot.plant?.hasPest,
              'has-disease': plot.plant?.hasDisease
            }"
            @click="selectPlot(index)"
          >
            <div v-if="plot.plant" class="plant-display">
              <span class="plant-icon">{{ plantIcon(plot.plant.stage) }}</span>
              <span class="plant-stage">{{ plantStageText(plot.plant.stage) }}</span>
              <span class="plant-gene" v-if="plot.plant.gene.length === 2">
                {{ plot.plant.gene[0] }}<sub>{{ plot.plant.gene[1] }}</sub>
              </span>
              <span class="plant-color" :style="{ backgroundColor: plot.plant.color }"></span>
            </div>
            <div v-else class="empty-plot">
              <span class="empty-icon">🌾</span>
              <span class="empty-text">空地块</span>
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- 独立组件模态框 -->
    <div v-if="showPlantManager" class="modal-backdrop" @click="showPlantManager = false">
      <div class="modal-content large-modal" @click.stop>
        <PlantManager 
          :garden="gameState.garden || []"
          :resources="gameState.resources || {}"
          :seed-inventory="gameState.seedInventory || {}"
          @water-plant="waterPlant"
          @fertilize-plant="fertilizePlant"
          @remove-plant="removePlant"
          @plant-seed="plantSeed"
          @select-plant="selectPlot"
          @start-pollination="startPollination"
          @pollinate-plants="handlePollination"
        />
      </div>
    </div>

    <div v-if="showResourceManager" class="modal-backdrop" @click="showResourceManager = false">
      <div class="modal-content large-modal" @click.stop>
        <ResourceManager 
          :resources="gameState.resources || {}"
          @craft-resource="craftResource"
          @collect-resource="collectResource"
          @deploy-ladybug="deployLadybug"
          @use-pesticide="usePesticide"
          @compost-waste="compostWaste"
        />
      </div>
    </div>

    <div v-if="showSeasonDisplay" class="modal-backdrop" @click="showSeasonDisplay = false">
      <div class="modal-content large-modal" @click.stop>
        <SeasonDisplay 
          :season="gameState.season || 'spring'"
          :day-count="gameState.dayCount || 0"
          :day-in-season="gameState.dayInSeason || 0"
          :current-events="gameState.currentEvents || []"
          @end-day="endDay"
          @event-action="handleEventAction"
        />
      </div>
    </div>

    <div v-if="showAchievementDisplay" class="modal-backdrop" @click="showAchievementDisplay = false">
      <div class="modal-content large-modal" @click.stop>
        <AchievementDisplay 
          :achievements="Object.values(gameState.achievements || {})"
          :day-count="gameState.dayCount || 0"
        />
      </div>
    </div>

    <div v-if="showSaveManager" class="modal-backdrop" @click="showSaveManager = false">
      <div class="modal-content large-modal" @click.stop>
        <SaveManager 
          :current-save-data="gameState"
          :current-save-slot="currentSaveSlot"
          @save-game="saveToSlot"
          @load-game="loadSave"
          @new-game="newGame"
          @delete-save="deleteSave"
          @export-save="exportSave"
          @import-save="importSave"
        />
      </div>
    </div>

    <!-- 地块详情面板 -->
    <aside class="action-panel">
      <div v-if="selectedPlot !== null" class="plot-details">
        <div class="plot-header">
          <h2>地块详情</h2>
          <button @click="showPlantManager = true" class="full-manager-btn">
            完整管理
          </button>
        </div>
        <div class="plot-info">
          <span class="plot-index">地块 #{{ selectedPlot + 1 }}</span>
          <button 
            v-if="!selectedPlant"
            @click="showResourceManager = true"
            class="resource-btn"
          >
            资源管理
          </button>
        </div>

        <div v-if="selectedPlant" class="plant-details">
          <h3>{{ selectedPlant.name }}</h3>
          <div class="plant-stats">
            <div class="stat-item">
              <label>基因:</label>
              <span>{{ selectedPlant.gene }}</span>
            </div>
            <div class="stat-item">
              <label>阶段:</label>
              <span>{{ plantStageText(selectedPlant.stage) }}</span>
            </div>
            <div class="stat-item">
              <label>生长进度:</label>
              <div class="progress-bar">
                <div class="progress-fill" :style="{ width: selectedPlant.growthProgress + '%' }"></div>
              </div>
            </div>
            <div class="stat-item">
              <label>状态:</label>
              <span :class="plantStatusClass(selectedPlant)">
                {{ plantStatusText(selectedPlant) }}
              </span>
            </div>
          </div>

          <div class="plant-actions">
            <button 
              @click="waterPlant"
              :disabled="(gameState.garden[selectedPlot]?.watered || false) || (gameState.resources?.water || 0) <= 0"
              class="action-btn"
            >
              💧 浇水 ({{ gameState.resources?.water || 0 }})
            </button>
            <button 
              @click="fertilizePlant"
              :disabled="(gameState.garden[selectedPlot]?.fertilized || false) || (gameState.resources?.fertilizer || 0) <= 0"
              class="action-btn"
            >
              🧪 施肥 ({{ gameState.resources?.fertilizer || 0 }})
            </button>
            <button 
              @click="removePlant"
              class="action-btn danger"
            >
              🗑️ 移除
            </button>
          </div>

          <div v-if="canPollinate(selectedPlant)" class="pollination-section">
            <h3>授粉操作</h3>
            <div class="pollination-controls">
              <button 
                @click="startPollination"
                :disabled="pollinatingIndex !== null"
                class="action-btn primary"
              >
                🌼 开始授粉
              </button>
              <button 
                v-if="pollinatingIndex !== null"
                @click="cancelPollination"
                class="action-btn"
              >
                ❌ 取消
              </button>
            </div>
          </div>
        </div>

        <div v-else class="empty-plot-actions">
          <h3>空地块</h3>
          <div class="plant-selection">
            <select v-model="selectedSeedType" class="seed-select">
              <option value="">选择种子...</option>
              <option 
                v-for="(count, typeId) in (gameState.seedInventory || {})" 
                :key="typeId"
                :value="typeId"
                :disabled="count <= 0"
              >
                {{ seedName(typeId) }} ({{ count }})
              </option>
            </select>
            <button 
              @click="plantSelectedSeed"
              :disabled="!selectedSeedType || !(gameState.seedInventory || {})[selectedSeedType] || (gameState.seedInventory || {})[selectedSeedType] <= 0"
              class="action-btn primary"
            >
              🌱 种植
            </button>
          </div>
        </div>
      </div>

      <div v-else class="selection-hint">
        <p>选择一个地块查看详情</p>
        <span class="hint-icon">👆</span>
        <div class="quick-actions">
          <button @click="showPlantManager = true" class="quick-action-btn">
            🌱 植物管理
          </button>
          <button @click="showResourceManager = true" class="quick-action-btn">
            💧 资源管理
          </button>
        </div>
      </div>
    </aside>

    <!-- 谱系树对话框 -->
    <div v-if="showPedigree" class="modal-backdrop" @click="showPedigree = false">
      <div class="modal-content pedigree-modal" @click.stop>
        <PedigreeTree 
          :selected-plant="selectedPlant"
          :garden="gameState.garden"
          @close="showPedigree = false"
        />
      </div>
    </div>

    <!-- 设置对话框 -->
    <div v-if="showSettings" class="modal-backdrop" @click="showSettings = false">
      <div class="modal-content" @click.stop>
        <h2>游戏设置</h2>
        <div class="settings-form">
          <div class="setting-item">
            <label>自动保存间隔:</label>
            <select v-model="autoSaveInterval">
              <option value="300000">5分钟</option>
              <option value="600000">10分钟</option>
              <option value="1800000">30分钟</option>
              <option value="0">关闭</option>
            </select>
          </div>
          <div class="setting-item">
            <label>音效:</label>
            <input type="checkbox" v-model="soundEnabled">
          </div>
          <div class="setting-item">
            <label>背景音乐:</label>
            <input type="checkbox" v-model="musicEnabled">
          </div>
          <div class="setting-item danger">
            <button @click="resetGame" class="modal-btn danger">
              重置游戏
            </button>
            <p class="reset-warning">这将删除所有游戏进度！</p>
          </div>
        </div>
        <button @click="showSettings = false" class="modal-btn">关闭</button>
      </div>
    </div>

    <!-- 消息提示 -->
    <div v-if="showMessage" class="message-toast" :class="messageType">
      <span class="message-content">{{ messageContent }}</span>
      <button @click="showMessage = false" class="close-btn">×</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, inject } from 'vue'
import PedigreeTree from './components/PedigreeTree.vue'
import PlantManager from './components/PlantManager.vue'
import ResourceManager from './components/ResourceManager.vue'
import SeasonDisplay from './components/SeasonDisplay.vue'
import AchievementDisplay from './components/AchievementDisplay.vue'
import SaveManager from './components/SaveManager.vue'

// 注入游戏状态管理器
const gameStateManager = inject('gameStateManager')

// 响应式状态
const gameState = ref({})
const saveSlots = ref([])
const achievements = ref([])
const achievementSummary = ref({ unlocked: 0, total: 0, percentage: 0 })

// UI 状态
const selectedPlot = ref(null)
const selectedSeedType = ref('')
const pollinatingIndex = ref(null)
const showPlantManager = ref(false)
const showResourceManager = ref(false)
const showSeasonDisplay = ref(false)
const showAchievementDisplay = ref(false)
const showSaveManager = ref(false)
const showPedigree = ref(false)
const showSettings = ref(false)
const showMessage = ref(false)
const messageContent = ref('')
const messageType = ref('info')

// 存档状态
const currentSaveSlot = ref(0)

// 设置
const autoSaveInterval = ref(300000)
const soundEnabled = ref(true)
const musicEnabled = ref(true)

// 计算属性
const selectedPlant = computed(() => {
  if (selectedPlot.value !== null && gameState.value.garden[selectedPlot.value]) {
    return gameState.value.garden[selectedPlot.value].plant
  }
  return null
})

// 生命周期
onMounted(() => {
  // 初始化游戏状态
  gameState.value = gameStateManager.gameState
  
  // 加载存档槽位
  loadSaveSlots()
  
  // 加载成就
  loadAchievements()
  
  // 注册事件监听器
  gameStateManager.on('game_saved', handleGameSaved)
  gameStateManager.on('game_loaded', handleGameLoaded)
  gameStateManager.on('achievements_unlocked', handleAchievementsUnlocked)
  gameStateManager.on('day_ended', handleDayEnded)
})

// 方法
function loadSaveSlots() {
  saveSlots.value = gameStateManager.saveSystem.getSaveSlots()
}

function loadAchievements() {
  achievements.value = Object.values(gameState.value.achievements)
  updateAchievementSummary()
}

function updateAchievementSummary() {
  const unlocked = achievements.value.filter(a => a.unlocked).length
  const total = achievements.value.length
  achievementSummary.value = {
    unlocked,
    total,
    percentage: total > 0 ? Math.round((unlocked / total) * 100) : 0
  }
}

function seasonName(season) {
  const names = {
    spring: '春季',
    summer: '夏季',
    autumn: '秋季',
    winter: '冬季'
  }
  return names[season] || '未知季节'
}

function resourceIcon(type) {
  const icons = {
    water: '💧',
    fertilizer: '🧪',
    pesticide: '☠️',
    ladybug: '🐞',
    compost: '🌱'
  }
  return icons[type] || '📦'
}

function resourceName(type) {
  const names = {
    water: '水资源',
    fertilizer: '肥料',
    pesticide: '农药',
    ladybug: '瓢虫',
    compost: '堆肥'
  }
  return names[type] || type
}

function seedColor(typeId) {
  const config = gameStateManager.getSeedConfig(typeId)
  return config?.color || '#cccccc'
}

function seedName(typeId) {
  const config = gameStateManager.getSeedConfig(typeId)
  return config?.name || `未知种子 ${typeId}`
}

function plantIcon(stage) {
  const icons = ['🌱', '🌿', '🌾', '🌸', '🍎', '💀']
  return icons[stage] || '🌱'
}

function plantStageText(stage) {
  const texts = ['发芽', '幼苗', '成长', '开花', '结果', '枯萎']
  return texts[stage] || '未知'
}

function plantStatusClass(plant) {
  if (plant.hasPest) return 'status-pest'
  if (plant.hasDisease) return 'status-disease'
  return 'status-healthy'
}

function plantStatusText(plant) {
  if (plant.hasPest) return '遭受虫害'
  if (plant.hasDisease) return '遭受病害'
  return '健康'
}

function canCraft(type) {
  // 检查是否可以制作该资源
  return type === 'fertilizer' || type === 'pesticide'
}

function craftResource(type) {
  const result = gameStateManager.craftResource(type)
  if (result.success) {
    showToastMessage(`成功制作 ${resourceName(type)}`, 'success')
  } else {
    showToastMessage(result.error, 'error')
  }
}

function selectPlot(index) {
  if (pollinatingIndex.value !== null) {
    // 执行授粉
    const result = gameStateManager.pollinatePlants(pollinatingIndex.value, index)
    if (result.success) {
      showToastMessage(
        `授粉成功！获得了 ${seedName(result.seed.typeId)} 的种子`, 
        'success'
      )
    } else {
      showToastMessage(result.error, 'error')
    }
    pollinatingIndex.value = null
  } else {
    selectedPlot.value = index
  }
}

function plantSeed(typeId) {
  if (selectedPlot.value !== null) {
    const result = gameStateManager.plantSeed(selectedPlot.value, typeId)
    if (result.success) {
      showToastMessage(`已种植 ${seedName(typeId)}`, 'success')
    } else {
      showToastMessage(result.error, 'error')
    }
  } else {
    showToastMessage('请先选择一个地块', 'warning')
  }
}

function plantSelectedSeed() {
  if (selectedSeedType.value && selectedPlot.value !== null) {
    plantSeed(selectedSeedType.value)
  }
}

function waterPlant() {
  if (selectedPlot.value !== null) {
    const result = gameStateManager.waterPlant(selectedPlot.value)
    if (result.success) {
      showToastMessage('已浇水', 'success')
    } else {
      showToastMessage(result.error, 'error')
    }
  }
}

function fertilizePlant() {
  if (selectedPlot.value !== null) {
    const result = gameStateManager.fertilizePlant(selectedPlot.value)
    if (result.success) {
      showToastMessage('已施肥', 'success')
    } else {
      showToastMessage(result.error, 'error')
    }
  }
}

function removePlant() {
  if (selectedPlot.value !== null) {
    gameState.value.garden[selectedPlot.value].plant = null
    showToastMessage('已移除植物', 'info')
  }
}

function startPollination() {
  if (selectedPlot.value !== null && selectedPlant.value) {
    pollinatingIndex.value = selectedPlot.value
    showToastMessage('请选择另一株花进行授粉', 'info')
  }
}

function handlePollination(data) {
  const result = gameStateManager.pollinatePlants(data.fromIndex, data.toIndex)
  if (result.success) {
    showToastMessage(
      `授粉成功！获得了 ${seedName(result.seed.typeId)} 的种子`, 
      'success'
    )
  } else {
    showToastMessage(result.error, 'error')
  }
}

function collectResource(type) {
  // 实现资源收集逻辑
  showToastMessage(`正在收集 ${resourceName(type)}...`, 'info')
  setTimeout(() => {
    const amount = type === 'water' ? Math.floor(Math.random() * 5) + 2 : 1
    gameState.value.resources[type] = (gameState.value.resources[type] || 0) + amount
    showToastMessage(`成功收集 ${amount} 个 ${resourceName(type)}`, 'success')
  }, 2000)
}

function deployLadybug() {
  if ((gameState.value.resources?.ladybug || 0) > 0) {
    gameState.value.resources.ladybug -= 1
    // 减少虫害概率
    gameState.value.ecologicalBalance = Math.min(2.0, (gameState.value.ecologicalBalance || 1.0) + 0.2)
    showToastMessage('已部署瓢虫，虫害概率降低', 'success')
  } else {
    showToastMessage('瓢虫数量不足', 'error')
  }
}

function usePesticide() {
  if ((gameState.value.resources?.pesticide || 0) > 0) {
    gameState.value.resources.pesticide -= 1
    // 清除所有植物的虫害
    gameState.value.garden.forEach(plot => {
      if (plot.plant) {
        plot.plant.hasPest = false
      }
    })
    // 暂时降低生态平衡
    gameState.value.ecologicalBalance = Math.max(0.5, (gameState.value.ecologicalBalance || 1.0) - 0.1)
    showToastMessage('已使用农药，清除所有虫害', 'success')
  } else {
    showToastMessage('农药数量不足', 'error')
  }
}

function compostWaste() {
  if ((gameState.value.resources?.compost || 0) > 0) {
    gameState.value.resources.compost -= 1
    // 随机生成肥料或其他资源
    const rewardType = Math.random() > 0.3 ? 'fertilizer' : 'water'
    const amount = Math.floor(Math.random() * 3) + 2
    gameState.value.resources[rewardType] = (gameState.value.resources[rewardType] || 0) + amount
    showToastMessage(
      `堆肥完成，获得 ${amount} 个 ${resourceName(rewardType)}`, 
      'success'
    )
  } else {
    showToastMessage('堆肥数量不足', 'error')
  }
}

function handleEventAction(event) {
  // 处理季节事件操作
  showToastMessage(`已处理事件: ${event.title}`, 'success')
}

function newGame(slotIndex) {
  if (confirm('确定要开始新游戏吗？现有存档将被覆盖！')) {
    gameStateManager.resetGame()
    gameState.value = gameStateManager.gameState
    loadAchievements()
    loadSaveSlots()
    showToastMessage('新游戏已开始', 'success')
    showSaveManager.value = false
  }
}

function cancelPollination() {
  pollinatingIndex.value = null
  showToastMessage('已取消授粉', 'info')
}

function canPollinate(plant) {
  return plant && plant.stage === 3 // 开花阶段
}

function endDay() {
  const result = gameStateManager.processDay()
  showToastMessage(`已进入第 ${gameState.value.dayCount} 天`, 'success')
  
  // 显示季节变化
  if (result.seasonChanged) {
    showToastMessage(
      `季节变化: ${seasonName(gameState.value.season)} 到来了！`, 
      'info'
    )
  }
  
  // 显示新事件
  if (result.events.length > 0) {
    result.events.forEach(event => {
      showToastMessage(event.message, event.type || 'info')
    })
  }
}

function saveToSlot(slot) {
  const result = gameStateManager.saveGame(slot)
  if (result.success) {
    showToastMessage(`已保存到存档槽位 ${slot + 1}`, 'success')
    loadSaveSlots()
  } else {
    showToastMessage(result.error, 'error')
  }
}

function loadSave(slot) {
  const result = gameStateManager.loadGame(slot)
  if (result.success) {
    showToastMessage(`已加载存档槽位 ${slot + 1}`, 'success')
    gameState.value = gameStateManager.gameState
    loadAchievements()
    loadSaveSlots()
    showSaveDialog.value = false
  } else {
    showToastMessage(result.error, 'error')
  }
}

function deleteSave(slot) {
  if (confirm('确定要删除这个存档吗？')) {
    const result = gameStateManager.saveSystem.deleteSave(slot)
    if (result.success) {
      showToastMessage(`已删除存档槽位 ${slot + 1}`, 'info')
      loadSaveSlots()
    } else {
      showToastMessage(result.error, 'error')
    }
  }
}

function exportSave() {
  const result = gameStateManager.saveSystem.exportSave(0)
  if (result.success) {
    // 创建下载链接
    const link = document.createElement('a')
    link.href = result.url
    link.download = `gene-garden-save-${Date.now()}.json`
    link.click()
    showToastMessage('存档已导出', 'success')
  } else {
    showToastMessage(result.error, 'error')
  }
}

function importSave() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json'
  input.onchange = (e) => {
    const file = e.target.files[0]
    if (file) {
      gameStateManager.saveSystem.importSave(file, 0)
        .then(result => {
          showToastMessage('存档已导入', 'success')
          loadSave(0)
        })
        .catch(error => {
          showToastMessage(error.error, 'error')
        })
    }
  }
  input.click()
}

function resetGame() {
  if (confirm('确定要重置游戏吗？所有进度都将丢失！')) {
    gameStateManager.resetGame()
    gameState.value = gameStateManager.gameState
    loadAchievements()
    loadSaveSlots()
    showToastMessage('游戏已重置', 'info')
    showSettings.value = false
  }
}

function showToastMessage(content, type = 'info') {
  messageContent.value = content
  messageType.value = type
  showMessage.value = true
  
  // 自动关闭
  setTimeout(() => {
    showMessage.value = false
  }, 3000)
}

function formatDate(timestamp) {
  if (!timestamp) return '从未'
  const date = new Date(timestamp)
  return date.toLocaleString()
}

function formatPlayTime(milliseconds) {
  if (!milliseconds) return '0分钟'
  const minutes = Math.floor(milliseconds / 60000)
  const hours = Math.floor(minutes / 60)
  
  if (hours > 0) {
    return `${hours}小时 ${minutes % 60}分钟`
  }
  return `${minutes}分钟`
}

// 事件处理
function handleGameSaved(data) {
  loadSaveSlots()
}

function handleGameLoaded(data) {
  gameState.value = gameStateManager.gameState
  loadAchievements()
  loadSaveSlots()
}

function handleAchievementsUnlocked(data) {
  loadAchievements()
  data.forEach(achievement => {
    showToastMessage(`解锁成就: ${achievement.name}`, 'success')
  })
}

function handleDayEnded(data) {
  gameState.value = gameStateManager.gameState
  loadAchievements()
}
</script>

<style>
.app-container {
  min-height: 100vh;
  background: linear-gradient(to bottom, #f0f8ff, #e6f7ff);
  font-family: 'Arial', sans-serif;
}

.app-header {
  background: #2c3e50;
  color: white;
  padding: 1rem 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

.header-left .app-title {
  margin: 0 0 0.5rem 0;
  font-size: 1.8rem;
}

.game-info {
  display: flex;
  gap: 1.5rem;
  font-size: 0.9rem;
}

.info-item {
  padding: 0.2rem 0.5rem;
  background: rgba(255,255,255,0.1);
  border-radius: 12px;
}

.header-right {
  display: flex;
  gap: 1rem;
}

.icon-btn {
  width: 40px;
  height: 40px;
  border: none;
  background: rgba(255,255,255,0.1);
  color: white;
  border-radius: 50%;
  font-size: 1.2rem;
  cursor: pointer;
}

.icon-btn:hover {
  background: rgba(255,255,255,0.2);
}

/* 大型模态框样式 */
.large-modal {
  max-width: 90vw;
  max-height: 90vh;
  width: 800px;
  overflow-y: auto;
}

/* 地块详情面板扩展样式 */
.plot-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.full-manager-btn {
  background: #3498db;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.9rem;
}

.full-manager-btn:hover {
  background: #2980b9;
}

.resource-btn {
  background: #2ecc71;
  color: white;
  border: none;
  padding: 0.3rem 0.8rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.8rem;
  margin-top: 0.5rem;
}

.resource-btn:hover {
  background: #27ae60;
}

/* 快速操作按钮 */
.quick-actions {
  margin-top: 2rem;
  display: flex;
  gap: 1rem;
}

.quick-action-btn {
  background: #3498db;
  color: white;
  border: none;
  padding: 0.8rem 1.2rem;
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.9rem;
  width: 100%;
}

.quick-action-btn:hover {
  background: #2980b9;
  transition: background 0.3s;
}

.icon-btn:hover {
  background: rgba(255,255,255,0.2);
}

.main-content {
  display: grid;
  grid-template-columns: 280px 1fr 280px;
  gap: 2rem;
  padding: 2rem;
  max-width: 1600px;
  margin: 0 auto;
}

.resource-panel {
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}

.resource-panel h2 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
  font-size: 1.2rem;
}

.resource-list, .seed-list {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  margin-bottom: 2rem;
}

.resource-item, .seed-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.8rem;
  background: #f8f9fa;
  border-radius: 8px;
  transition: background 0.3s;
}

.resource-item:hover, .seed-item:hover {
  background: #e9ecef;
}

.resource-icon, .seed-color {
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-size: 1.2rem;
}

.seed-color {
  border: 2px solid #dee2e6;
}

.resource-name, .seed-name {
  flex: 1;
  margin: 0 0.5rem;
  font-weight: 500;
}

.resource-amount, .seed-count {
  font-weight: bold;
  color: #2c3e50;
}

.craft-btn, .plant-btn {
  background: #3498db;
  color: white;
  border: none;
  padding: 0.3rem 0.6rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.8rem;
  transition: background 0.3s;
}

.craft-btn:hover, .plant-btn:hover {
  background: #2980b9;
}

.garden-area {
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}

.garden-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.garden-header h2 {
  margin: 0;
  color: #2c3e50;
  font-size: 1.5rem;
}

.garden-controls {
  display: flex;
  gap: 1rem;
}

.end-day-btn, .pedigree-btn {
  background: #2ecc71;
  color: white;
  border: none;
  padding: 0.6rem 1.2rem;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1rem;
  transition: background 0.3s;
}

.end-day-btn:hover, .pedigree-btn:hover {
  background: #27ae60;
}

.garden-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 0.5rem;
  aspect-ratio: 1;
  background: #ecf0f1;
  padding: 1rem;
  border-radius: 8px;
}

.garden-plot {
  background: #bdc3c7;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
  overflow: hidden;
}

.garden-plot:hover {
  transform: scale(1.02);
  box-shadow: 0 4px 15px rgba(0,0,0,0.2);
}

.garden-plot.has-plant {
  background: #95a5a6;
}

.garden-plot.watered::after {
  content: '💧';
  position: absolute;
  top: 2px;
  right: 2px;
  font-size: 0.8rem;
}

.garden-plot.fertilized::after {
  content: '🧪';
  position: absolute;
  top: 2px;
  left: 2px;
  font-size: 0.8rem;
}

.garden-plot.has-pest::before {
  content: '🐛';
  position: absolute;
  bottom: 2px;
  left: 2px;
  font-size: 0.8rem;
}

.garden-plot.has-disease::before {
  content: '🦠';
  position: absolute;
  bottom: 2px;
  right: 2px;
  font-size: 0.8rem;
}

.plant-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 0.5rem;
}

.plant-icon {
  font-size: 1.5rem;
  margin-bottom: 0.3rem;
}

.plant-stage {
  font-size: 0.7rem;
  color: #666;
  margin-bottom: 0.3rem;
}

.plant-gene {
  font-size: 0.8rem;
  font-weight: bold;
  margin-bottom: 0.3rem;
}

.plant-color {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 1px solid #333;
}

.empty-plot {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  color: #666;
}

.empty-icon {
  font-size: 1.5rem;
  margin-bottom: 0.3rem;
}

.empty-text {
  font-size: 0.7rem;
}

.action-panel {
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}

.plot-details h2 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
  font-size: 1.2rem;
}

.plot-info {
  margin-bottom: 1rem;
  padding: 0.8rem;
  background: #f8f9fa;
  border-radius: 8px;
}

.plant-details h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.plant-stats {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.stat-item label {
  font-weight: 500;
  color: #666;
  font-size: 0.9rem;
}

.progress-bar {
  width: 100%;
  height: 10px;
  background: #e9ecef;
  border-radius: 5px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #3498db;
  transition: width 0.3s;
}

.plant-actions {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  margin-bottom: 1.5rem;
}

.action-btn {
  background: #3498db;
  color: white;
  border: none;
  padding: 0.8rem;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1rem;
  transition: background 0.3s;
}

.action-btn:hover:not(:disabled) {
  background: #2980b9;
}

.action-btn:disabled {
  background: #bdc3c7;
  cursor: not-allowed;
}

.action-btn.primary {
  background: #2ecc71;
}

.action-btn.primary:hover:not(:disabled) {
  background: #27ae60;
}

/* 季节样式 */
.season-spring {
  color: #2ecc71;
}

.season-summer {
  color: #f39c12;
}

.season-autumn {
  color: #e67e22;
}

.season-winter {
  color: #3498db;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .main-content {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
  
  .resource-panel {
    order: 2;
  }
  
  .action-panel {
    order: 3;
  }
  
  .garden-area {
    order: 1;
  }
}

@media (max-width: 768px) {
  .app-header {
    flex-direction: column;
    gap: 1rem;
    padding: 1rem;
  }
  
  .game-info {
    flex-wrap: wrap;
    justify-content: center;
  }
  
  .garden-grid {
    grid-template-columns: repeat(3, 1fr);
  }
  
  .modal-content {
    margin: 1rem;
    padding: 1.5rem;
  }
}

@media (max-width: 480px) {
  .garden-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .plant-icon {
    font-size: 1.2rem;
  }
  
  .plant-stage {
    font-size: 0.6rem;
  }
}
</style>