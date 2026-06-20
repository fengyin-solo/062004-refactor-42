<template>
  <div class="resource-manager">
    <h2>资源管理</h2>
    
    <!-- 资源概览 -->
    <div class="resource-grid">
      <div 
        class="resource-card" 
        v-for="(amount, type) in resources" 
        :key="type"
        :class="{ 'low': amount < 5, 'empty': amount <= 0 }"
      >
        <div class="resource-header">
          <span class="resource-icon">{{ resourceIcon(type) }}</span>
          <div class="resource-info">
            <h3>{{ resourceName(type) }}</h3>
            <span class="resource-amount">{{ amount }}</span>
          </div>
        </div>
        
        <div class="resource-actions">
          <button 
            v-if="canCraft(type)"
            @click="craftResource(type)"
            :disabled="!canAffordCraft(type)"
            class="craft-btn"
            title="制作资源"
          >
            制作
          </button>
          <button 
            v-if="canCollect(type)"
            @click="collectResource(type)"
            :disabled="isCollecting"
            class="collect-btn"
          >
            {{ isCollecting ? '收集中...' : '收集' }}
          </button>
        </div>
        
        <div v-if="getCraftRecipe(type)" class="craft-recipe">
          <small>配方: {{ formatRecipe(getCraftRecipe(type)) }}</small>
        </div>
      </div>
    </div>

    <!-- 制作队列 -->
    <div v-if="craftQueue.length > 0" class="craft-queue">
      <h3>制作队列</h3>
      <div class="queue-list">
        <div 
          class="queue-item" 
          v-for="(item, index) in craftQueue" 
          :key="index"
        >
          <span class="queue-icon">{{ resourceIcon(item.type) }}</span>
          <span class="queue-name">{{ resourceName(item.type) }}</span>
          <span class="queue-progress">{{ item.progress }}%</span>
          <div class="progress-bar">
            <div class="progress-fill" :style="{ width: item.progress + '%' }"></div>
          </div>
          <button @click="cancelCraft(index)" class="cancel-btn">×</button>
        </div>
      </div>
    </div>

    <!-- 资源统计 -->
    <div class="resource-stats">
      <h3>资源统计</h3>
      <div class="stats-grid">
        <div class="stat-item">
          <label>总制作次数:</label>
          <span>{{ statistics.totalCrafts }}</span>
        </div>
        <div class="stat-item">
          <label>总收集次数:</label>
          <span>{{ statistics.totalCollections }}</span>
        </div>
        <div class="stat-item">
          <label>资源消耗总量:</label>
          <span>{{ statistics.totalResourcesUsed }}</span>
        </div>
        <div class="stat-item">
          <label>资源产出总量:</label>
          <span>{{ statistics.totalResourcesProduced }}</span>
        </div>
      </div>
    </div>

    <!-- 特殊资源操作 -->
    <div class="special-actions">
      <h3>特殊操作</h3>
      <div class="action-grid">
        <button 
          @click="deployLadybug"
          :disabled="resources.ladybug <= 0"
          class="special-btn"
        >
          🐞 部署瓢虫 ({{ resources.ladybug || 0 }})
        </button>
        <button 
          @click="usePesticide"
          :disabled="resources.pesticide <= 0"
          class="special-btn danger"
        >
          ☠️ 使用农药 ({{ resources.pesticide || 0 }})
        </button>
        <button 
          @click="compostOrganicWaste"
          :disabled="resources.compost <= 0"
          class="special-btn"
        >
          🌱 堆肥处理 ({{ resources.compost || 0 }})
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  resources: {
    type: Object,
    required: true
  },
  statistics: {
    type: Object,
    default: () => ({
      totalCrafts: 0,
      totalCollections: 0,
      totalResourcesUsed: 0,
      totalResourcesProduced: 0
    })
  }
})

const emit = defineEmits([
  'craft-resource',
  'collect-resource',
  'deploy-ladybug',
  'use-pesticide',
  'compost-waste'
])

const gameStateManager = inject('gameStateManager')

// 状态
const craftQueue = ref([])
const isCollecting = ref(false)
const updateInterval = ref(null)

// 方法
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

function canCraft(type) {
  return ['fertilizer', 'pesticide', 'compost'].includes(type)
}

function canCollect(type) {
  return type === 'water' // 只有水可以直接收集
}

function getCraftRecipe(type) {
  const recipes = {
    fertilizer: { compost: 2 },
    pesticide: { compost: 3 },
    compost: { water: 1 }
  }
  return recipes[type]
}

function canAffordCraft(type) {
  const recipe = getCraftRecipe(type)
  if (!recipe) return false
  
  return Object.entries(recipe).every(([resource, amount]) => {
    return (props.resources[resource] || 0) >= amount
  })
}

function formatRecipe(recipe) {
  return Object.entries(recipe).map(([resource, amount]) => {
    return `${amount} ${resourceName(resource)}`
  }).join(' + ')
}

function craftResource(type) {
  if (canAffordCraft(type)) {
    emit('craft-resource', type)
    
    // 添加到制作队列
    craftQueue.value.push({
      type,
      progress: 0,
      startTime: Date.now()
    })
  }
}

function collectResource(type) {
  isCollecting.value = true
  emit('collect-resource', type)
  
  // 模拟收集时间
  setTimeout(() => {
    isCollecting.value = false
  }, 2000)
}

function cancelCraft(index) {
  craftQueue.value.splice(index, 1)
}

function deployLadybug() {
  emit('deploy-ladybug')
}

function usePesticide() {
  emit('use-pesticide')
}

function compostOrganicWaste() {
  emit('compost-waste')
}

// 更新制作队列进度
function updateCraftQueue() {
  const now = Date.now()
  craftQueue.value.forEach(item => {
    const elapsed = now - item.startTime
    const progress = Math.min(100, (elapsed / 5000) * 100) // 5秒完成
    item.progress = Math.floor(progress)
    
    if (item.progress >= 100) {
      // 制作完成
      setTimeout(() => {
        const index = craftQueue.value.findIndex(i => i === item)
        if (index !== -1) {
          craftQueue.value.splice(index, 1)
        }
      }, 100)
    }
  })
}

// 生命周期
onMounted(() => {
  updateInterval.value = setInterval(updateCraftQueue, 100)
})

onUnmounted(() => {
  if (updateInterval.value) {
    clearInterval(updateInterval.value)
  }
})
</script>

<style scoped>
.resource-manager {
  padding: 1rem;
}

.resource-manager h2 {
  margin: 0 0 1.5rem 0;
  color: #2c3e50;
}

.resource-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1rem;
  margin-bottom: 2rem;
}

.resource-card {
  background: #f8f9fa;
  border-radius: 12px;
  padding: 1rem;
  border: 2px solid transparent;
  transition: all 0.3s;
}

.resource-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}

.resource-card.low {
  border-color: #f39c12;
  background: #fff9e6;
}

.resource-card.empty {
  border-color: #e74c3c;
  background: #fdf2f2;
}

.resource-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.resource-icon {
  font-size: 2rem;
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(52, 152, 219, 0.1);
  border-radius: 50%;
}

.resource-info h3 {
  margin: 0 0 0.3rem 0;
  color: #2c3e50;
  font-size: 1.1rem;
}

.resource-amount {
  font-size: 1.5rem;
  font-weight: bold;
  color: #3498db;
}

.resource-actions {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.craft-btn, .collect-btn {
  flex: 1;
  background: #3498db;
  color: white;
  border: none;
  padding: 0.6rem;
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: background 0.3s;
}

.craft-btn:hover:not(:disabled), .collect-btn:hover:not(:disabled) {
  background: #2980b9;
}

.craft-btn:disabled, .collect-btn:disabled {
  background: #bdc3c7;
  cursor: not-allowed;
}

.collect-btn {
  background: #2ecc71;
}

.collect-btn:hover:not(:disabled) {
  background: #27ae60;
}

.craft-recipe {
  text-align: center;
  padding: 0.5rem;
  background: #e9ecef;
  border-radius: 6px;
  font-size: 0.8rem;
  color: #666;
}

.craft-queue {
  background: white;
  border-radius: 12px;
  padding: 1rem;
  margin-bottom: 2rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.craft-queue h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.queue-list {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.queue-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.8rem;
  background: #f8f9fa;
  border-radius: 8px;
}

.queue-icon {
  font-size: 1.2rem;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(52, 152, 219, 0.1);
  border-radius: 50%;
}

.queue-name {
  flex: 1;
  font-weight: 500;
  color: #2c3e50;
}

.queue-progress {
  width: 60px;
  text-align: right;
  font-weight: bold;
  color: #3498db;
}

.progress-bar {
  flex: 1;
  height: 8px;
  background: #e9ecef;
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #3498db;
  transition: width 0.3s;
}

.cancel-btn {
  background: #e74c3c;
  color: white;
  border: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.resource-stats {
  background: white;
  border-radius: 12px;
  padding: 1rem;
  margin-bottom: 2rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.resource-stats h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 1rem;
}

.stat-item {
  background: #f8f9fa;
  padding: 1rem;
  border-radius: 8px;
  text-align: center;
}

.stat-item label {
  display: block;
  color: #666;
  font-size: 0.9rem;
  margin-bottom: 0.5rem;
}

.stat-item span {
  display: block;
  font-size: 1.5rem;
  font-weight: bold;
  color: #3498db;
}

.special-actions {
  background: white;
  border-radius: 12px;
  padding: 1rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.special-actions h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.action-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 1rem;
}

.special-btn {
  background: #3498db;
  color: white;
  border: none;
  padding: 1rem;
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: background 0.3s;
}

.special-btn:hover:not(:disabled) {
  background: #2980b9;
}

.special-btn:disabled {
  background: #bdc3c7;
  cursor: not-allowed;
}

.special-btn.danger {
  background: #e74c3c;
}

.special-btn.danger:hover:not(:disabled) {
  background: #c0392b;
}

@media (max-width: 768px) {
  .resource-grid {
    grid-template-columns: 1fr;
  }
  
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .action-grid {
    grid-template-columns: 1fr;
  }
}
</style>
