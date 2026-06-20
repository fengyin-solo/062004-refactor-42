<template>
  <div class="plant-manager">
    <h2>植物管理</h2>
    
    <!-- 植物状态概览 -->
    <div class="plant-overview">
      <div class="stat-card">
        <span class="stat-icon">🌱</span>
        <span class="stat-number">{{ totalPlants }}</span>
        <span class="stat-label">总植物数</span>
      </div>
      <div class="stat-card">
        <span class="stat-icon">🌸</span>
        <span class="stat-number">{{ floweringPlants }}</span>
        <span class="stat-label">开花中</span>
      </div>
      <div class="stat-card">
        <span class="stat-icon">🍎</span>
        <span class="stat-number">{{ producingPlants }}</span>
        <span class="stat-label">结果中</span>
      </div>
      <div class="stat-card">
        <span class="stat-icon">💀</span>
        <span class="stat-number">{{ witheredPlants }}</span>
        <span class="stat-label">已枯萎</span>
      </div>
    </div>

    <!-- 植物列表 -->
    <div class="plant-list">
      <div 
        class="plant-card" 
        v-for="(plot, index) in garden" 
        :key="index"
        :class="{
          'has-plant': plot.plant,
          'selected': selectedIndex === index
        }"
        @click="selectPlant(index)"
      >
        <div v-if="plot.plant" class="plant-info">
          <div class="plant-header">
            <span class="plant-color" :style="{ backgroundColor: plot.plant.color }"></span>
            <div class="plant-basic">
              <h3>{{ plot.plant.name }}</h3>
              <span class="plant-id">#{{ index + 1 }}</span>
            </div>
            <span class="plant-stage-icon">{{ stageIcon(plot.plant.stage) }}</span>
          </div>
          
          <div class="plant-details">
            <div class="detail-row">
              <label>基因:</label>
              <span class="gene-display">{{ plot.plant.gene }}</span>
            </div>
            <div class="detail-row">
              <label>阶段:</label>
              <span>{{ stageText(plot.plant.stage) }}</span>
            </div>
            <div class="detail-row">
              <label>进度:</label>
              <div class="progress-bar">
                <div class="progress-fill" :style="{ width: plot.plant.growthProgress + '%' }"></div>
              </div>
            </div>
            <div class="detail-row">
              <label>状态:</label>
              <span :class="statusClass(plot.plant)">{{ statusText(plot.plant) }}</span>
            </div>
          </div>
          
          <div class="plant-actions">
            <button 
              @click.stop="waterPlant(index)"
              :disabled="plot.watered || resources.water <= 0"
              class="action-btn small"
              title="浇水"
            >
              💧 {{ resources.water }}
            </button>
            <button 
              @click.stop="fertilizePlant(index)"
              :disabled="plot.fertilized || resources.fertilizer <= 0"
              class="action-btn small"
              title="施肥"
            >
              🧪 {{ resources.fertilizer }}
            </button>
            <button 
              @click.stop="removePlant(index)"
              class="action-btn small danger"
              title="移除"
            >
              🗑️
            </button>
          </div>
        </div>
        
        <div v-else class="empty-plot">
          <span class="empty-icon">🌾</span>
          <span class="empty-text">空地块</span>
          <button 
            @click.stop="showPlantMenu(index)"
            class="action-btn small primary"
          >
            🌱 种植
          </button>
        </div>
      </div>
    </div>

    <!-- 种植菜单 -->
    <div v-if="showMenu" class="modal-backdrop" @click="closeMenu">
      <div class="plant-menu modal-content" @click.stop>
        <h3>种植种子</h3>
        <div class="seed-selection">
          <div 
            class="seed-option" 
            v-for="(count, typeId) in seedInventory" 
            :key="typeId"
            :class="{ 'available': count > 0 }"
            @click="plantSeed(typeId)"
          >
            <span class="seed-preview" :style="{ backgroundColor: seedColor(typeId) }"></span>
            <div class="seed-info">
              <span class="seed-name">{{ seedName(typeId) }}</span>
              <span class="seed-count">{{ count }} 个</span>
            </div>
            <span class="seed-gene">{{ seedGene(typeId) }}</span>
          </div>
        </div>
        <button @click="closeMenu" class="modal-btn">取消</button>
      </div>
    </div>

    <!-- 授粉操作 -->
    <div v-if="pollinatingIndex !== null" class="pollination-overlay">
      <div class="pollination-info">
        <h3>选择授粉目标</h3>
        <p>点击另一株开花的植物进行授粉</p>
        <button @click="cancelPollination" class="modal-btn">取消</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject } from 'vue'

const props = defineProps({
  garden: {
    type: Array,
    required: true
  },
  resources: {
    type: Object,
    required: true
  },
  seedInventory: {
    type: Object,
    required: true
  }
})

const emit = defineEmits([
  'water-plant',
  'fertilize-plant',
  'remove-plant',
  'plant-seed',
  'select-plant',
  'start-pollination',
  'pollinate-plants'
])

const gameStateManager = inject('gameStateManager')

// 状态
const selectedIndex = ref(null)
const showMenu = ref(false)
const menuPlotIndex = ref(null)
const pollinatingIndex = ref(null)

// 计算属性
const totalPlants = computed(() => {
  return props.garden.filter(plot => plot.plant).length
})

const floweringPlants = computed(() => {
  return props.garden.filter(plot => plot.plant && plot.plant.stage === 3).length
})

const producingPlants = computed(() => {
  return props.garden.filter(plot => plot.plant && plot.plant.stage === 4).length
})

const witheredPlants = computed(() => {
  return props.garden.filter(plot => plot.plant && plot.plant.stage === 5).length
})

// 方法
function selectPlant(index) {
  if (pollinatingIndex.value !== null) {
    // 执行授粉
    emit('pollinate-plants', pollinatingIndex.value, index)
    pollinatingIndex.value = null
  } else {
    selectedIndex.value = index
    emit('select-plant', index)
  }
}

function waterPlant(index) {
  emit('water-plant', index)
}

function fertilizePlant(index) {
  emit('fertilize-plant', index)
}

function removePlant(index) {
  if (confirm('确定要移除这株植物吗？')) {
    emit('remove-plant', index)
  }
}

function showPlantMenu(index) {
  menuPlotIndex.value = index
  showMenu.value = true
}

function closeMenu() {
  showMenu.value = false
  menuPlotIndex.value = null
}

function plantSeed(typeId) {
  if (menuPlotIndex.value !== null) {
    emit('plant-seed', menuPlotIndex.value, typeId)
    closeMenu()
  }
}

function startPollination(index) {
  pollinatingIndex.value = index
}

function cancelPollination() {
  pollinatingIndex.value = null
}

function stageIcon(stage) {
  const icons = ['🌱', '🌿', '🌾', '🌸', '🍎', '💀']
  return icons[stage] || '🌱'
}

function stageText(stage) {
  const texts = ['发芽', '幼苗', '成长', '开花', '结果', '枯萎']
  return texts[stage] || '未知'
}

function statusClass(plant) {
  if (plant.hasPest) return 'status-pest'
  if (plant.hasDisease) return 'status-disease'
  return 'status-healthy'
}

function statusText(plant) {
  if (plant.hasPest) return '遭受虫害'
  if (plant.hasDisease) return '遭受病害'
  return '健康'
}

function seedColor(typeId) {
  const config = gameStateManager.getSeedConfig(typeId)
  return config?.color || '#cccccc'
}

function seedName(typeId) {
  const config = gameStateManager.getSeedConfig(typeId)
  return config?.name || `未知种子 ${typeId}`
}

function seedGene(typeId) {
  const config = gameStateManager.getSeedConfig(typeId)
  return config?.gene || '??'
}
</script>

<style scoped>
.plant-manager {
  padding: 1rem;
}

.plant-manager h2 {
  margin: 0 0 1.5rem 0;
  color: #2c3e50;
}

.plant-overview {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.stat-card {
  background: #f8f9fa;
  padding: 1rem;
  border-radius: 12px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.stat-icon {
  font-size: 2rem;
}

.stat-number {
  font-size: 1.5rem;
  font-weight: bold;
  color: #3498db;
}

.stat-label {
  color: #666;
  font-size: 0.9rem;
}

.plant-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
  max-height: 70vh;
  overflow-y: auto;
  padding-right: 0.5rem;
}

.plant-card {
  background: white;
  border-radius: 12px;
  padding: 1rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  cursor: pointer;
  transition: all 0.3s;
}

.plant-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(0,0,0,0.15);
}

.plant-card.selected {
  border: 2px solid #3498db;
  background: rgba(52, 152, 219, 0.05);
}

.plant-card.has-plant {
  border-left: 4px solid #2ecc71;
}

.plant-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.plant-color {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 2px solid #dee2e6;
}

.plant-basic {
  flex: 1;
}

.plant-basic h3 {
  margin: 0 0 0.2rem 0;
  color: #2c3e50;
  font-size: 1.1rem;
}

.plant-id {
  color: #666;
  font-size: 0.8rem;
}

.plant-stage-icon {
  font-size: 1.5rem;
}

.plant-details {
  margin-bottom: 1rem;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.3rem 0;
  border-bottom: 1px solid #f1f3f4;
}

.detail-row:last-child {
  border-bottom: none;
}

.detail-row label {
  font-weight: 500;
  color: #666;
  font-size: 0.9rem;
}

.detail-row span {
  color: #333;
  font-weight: 500;
}

.gene-display {
  font-family: 'Courier New', monospace;
  background: #f8f9fa;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
}

.progress-bar {
  width: 100px;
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

.status-pest {
  color: #e67e22;
}

.status-disease {
  color: #e74c3c;
}

.status-healthy {
  color: #2ecc71;
}

.plant-actions {
  display: flex;
  gap: 0.5rem;
}

.action-btn {
  flex: 1;
  background: #3498db;
  color: white;
  border: none;
  padding: 0.6rem;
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

.action-btn.small {
  flex: none;
  padding: 0.4rem 0.6rem;
  font-size: 0.9rem;
}

.action-btn.primary {
  background: #2ecc71;
}

.action-btn.primary:hover:not(:disabled) {
  background: #27ae60;
}

.action-btn.danger {
  background: #e74c3c;
}

.action-btn.danger:hover:not(:disabled) {
  background: #c0392b;
}

.empty-plot {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: #666;
  padding: 2rem 1rem;
}

.empty-icon {
  font-size: 2rem;
  margin-bottom: 0.5rem;
}

.empty-text {
  margin-bottom: 1rem;
  font-size: 0.9rem;
}

.plant-menu {
  max-width: 500px;
  max-height: 80vh;
  overflow-y: auto;
}

.seed-selection {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  margin: 1rem 0;
}

.seed-option {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  background: #f8f9fa;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.3s;
}

.seed-option:hover {
  background: #e9ecef;
}

.seed-option.available {
  border-left: 4px solid #2ecc71;
}

.seed-option:not(.available) {
  opacity: 0.5;
  cursor: not-allowed;
}

.seed-preview {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 2px solid #dee2e6;
}

.seed-info {
  flex: 1;
}

.seed-name {
  display: block;
  font-weight: 500;
  color: #2c3e50;
  margin-bottom: 0.2rem;
}

.seed-count {
  font-size: 0.9rem;
  color: #666;
}

.seed-gene {
  font-family: 'Courier New', monospace;
  background: #e9ecef;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
  font-weight: bold;
}

.pollination-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1500;
}

.pollination-info {
  background: white;
  padding: 2rem;
  border-radius: 12px;
  text-align: center;
  max-width: 400px;
}

.pollination-info h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.pollination-info p {
  margin: 0 0 1.5rem 0;
  color: #666;
}

@media (max-width: 768px) {
  .plant-list {
    grid-template-columns: 1fr;
  }
  
  .plant-overview {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
