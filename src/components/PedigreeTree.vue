<template>
  <div class="pedigree-tree-container">
    <div class="pedigree-header">
      <h2>🌳 植物谱系树</h2>
      <div class="controls">
        <button @click="zoomIn" class="control-btn">🔍 放大</button>
        <button @click="zoomOut" class="control-btn">🔍 缩小</button>
        <button @click="resetZoom" class="control-btn">🔄 重置</button>
        <button @click="exportTree" class="control-btn">📥 导出</button>
      </div>
    </div>

    <div class="pedigree-content">
      <div 
        class="tree-canvas"
        :style="{ transform: `scale(${zoomLevel})`, transformOrigin: 'center center' }"
      >
        <div v-if="selectedPlant" class="tree-visualization">
          <div class="generation-labels">
            <div
              v-for="(generation, index) in generationPlants"
              :key="`gen_${index}`"
              class="generation-label"
            >
              <span>第 {{ index + 1 }} 代</span>
              <span class="count">({{ generation.length }})</span>
            </div>
          </div>
          
          <div class="tree-rows">
            <div
              v-for="(generation, genIndex) in generationPlants"
              :key="genIndex"
              class="generation-row"
            >
              <div
                v-for="(plant, plantIndex) in generation"
                :key="plant.id"
                class="plant-node"
                :class="{ selected: plant.id === selectedPlant.id, current: plant.isCurrent }"
                @click="selectPlant(plant)"
              >
                <div 
                  class="plant-color"
                  :style="{ backgroundColor: plant.color }"
                  :title="`${plant.name}\n基因: ${plant.gene}`"
                >
                  {{ plant.icon }}
                </div>
                <div class="plant-info">
                  <span class="plant-name">{{ plant.name }}</span>
                  <span class="plant-gene">{{ plant.gene }}</span>
                </div>
              </div>
              
              <!-- 连接线 -->
              <div 
                v-for="(connection, connIndex) in getConnectionsForGeneration(genIndex)"
                :key="connIndex"
                class="connection-line"
                :style="connection.style"
              >
                <svg class="connection-svg" viewBox="0 0 100 50">
                  <path 
                    :d="connection.path" 
                    stroke="#666" 
                    stroke-width="2" 
                    fill="none"
                    marker-end="url(#arrowhead)"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
        
        <div v-else class="empty-state">
          <p>请选择一株植物查看其谱系树</p>
          <span class="empty-icon">🌱</span>
        </div>
      </div>
    </div>

    <div v-if="selectedPlantDetails" class="plant-details">
      <h3>植物详情</h3>
      <div class="detail-section">
        <div class="detail-item">
          <label>名称:</label>
          <span>{{ selectedPlantDetails.name }}</span>
        </div>
        <div class="detail-item">
          <label>基因:</label>
          <span class="gene-display">{{ selectedPlantDetails.gene }}</span>
        </div>
        <div class="detail-item">
          <label>颜色:</label>
          <div 
            class="color-preview"
            :style="{ backgroundColor: selectedPlantDetails.color }"
          ></div>
        </div>
        <div class="detail-item">
          <label>世代:</label>
          <span>{{ selectedPlantDetails.generation }} 代</span>
        </div>
        <div class="detail-item">
          <label>创建时间:</label>
          <span>{{ formatDate(selectedPlantDetails.createdAt) }}</span>
        </div>
        <div v-if="selectedPlantDetails.parent1" class="detail-item">
          <label>父本:</label>
          <span class="parent-name">{{ selectedPlantDetails.parent1.name }}</span>
          <span class="parent-gene">({{ selectedPlantDetails.parent1.gene }})</span>
        </div>
        <div v-if="selectedPlantDetails.parent2" class="detail-item">
          <label>母本:</label>
          <span class="parent-name">{{ selectedPlantDetails.parent2.name }}</span>
          <span class="parent-gene">({{ selectedPlantDetails.parent2.gene }})</span>
        </div>
      </div>
      
      <div class="analysis-section">
        <h4>基因分析</h4>
        <div class="analysis-result">
          <div class="gene-breakdown">
            <div
              v-for="(geneInfo, index) in geneAnalysis"
              :key="index"
              class="gene-info"
            >
              <span class="gene-symbol">{{ geneInfo.symbol }}</span>
              <span class="gene-name">{{ geneInfo.name }}</span>
              <span class="gene-type">{{ geneInfo.type }}</span>
            </div>
          </div>
          <div class="dominance-info">
            <span>显性基因: {{ dominantGenes.join(', ') || '无' }}</span>
            <span>隐性基因: {{ recessiveGenes.join(', ') || '无' }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- SVG箭头定义 -->
    <svg style="position: absolute; width: 0; height: 0;">
      <defs>
        <marker 
          id="arrowhead" 
          markerWidth="10" 
          markerHeight="7" 
          refX="0" 
          refY="3.5" 
          orient="auto"
        >
          <polygon points="0 0, 10 3.5, 0 7" fill="#666" />
        </marker>
      </defs>
    </svg>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { GeneType } from '../types'

const props = defineProps({
  plant: Object,
  geneSystem: Object
})

const emit = defineEmits(['plant-selected'])

const selectedPlant = ref(null)
const zoomLevel = ref(1.0)
const maxZoom = 2.0
const minZoom = 0.3

const generationPlants = ref([])
const selectedPlantDetails = ref(null)
const geneAnalysis = ref([])
const dominantGenes = ref([])
const recessiveGenes = ref([])

watch(() => props.plant, (newPlant) => {
  if (newPlant) {
    selectPlant(newPlant)
  }
}, { immediate: true })

onMounted(() => {
  if (props.plant) {
    selectPlant(props.plant)
  }
})

const selectPlant = (plant) => {
  selectedPlant.value = plant
  selectedPlantDetails.value = plant
  emit('plant-selected', plant)
  
  // 构建谱系树
  buildPedigreeTree(plant)
  
  // 分析基因
  analyzeGenes(plant)
}

const buildPedigreeTree = (plant) => {
  const generations = new Map()
  
  // 递归遍历谱系
  const traverse = (currentPlant, generation = 0, isCurrent = false) => {
    if (!currentPlant) return
    
    // 添加到对应世代
    if (!generations.has(generation)) {
      generations.set(generation, [])
    }
    
    generations.get(generation).push({
      ...currentPlant,
      isCurrent,
      icon: getPlantIcon(currentPlant)
    })
    
    // 遍历父母
    if (currentPlant.parent1) {
      traverse(currentPlant.parent1, generation + 1, false)
    }
    if (currentPlant.parent2) {
      traverse(currentPlant.parent2, generation + 1, false)
    }
  }
  
  traverse(plant, 0, true)
  
  // 转换为数组并按世代排序
  generationPlants.value = Array.from(generations.entries())
    .sort(([a], [b]) => a - b)
    .map(([_, plants]) => plants)
}

const getPlantIcon = (plant) => {
  const stageIcons = {
    0: '🌰',
    1: '🌱',
    2: '🌿',
    3: '🌳',
    4: '🌸',
    5: '💫',
    6: '🍂'
  }
  return stageIcons[plant.stage] || '🌸'
}

const getConnectionsForGeneration = (genIndex) => {
  if (genIndex >= generationPlants.value.length - 1) {
    return []
  }
  
  const currentGen = generationPlants.value[genIndex]
  const nextGen = generationPlants.value[genIndex + 1]
  const connections = []
  
  currentGen.forEach((plant, index) => {
    if (plant.parent1 || plant.parent2) {
      const parentIndices = []
      
      if (plant.parent1) {
        const parentIndex = nextGen.findIndex(p => p.id === plant.parent1.id)
        if (parentIndex !== -1) {
          parentIndices.push(parentIndex)
        }
      }
      
      if (plant.parent2) {
        const parentIndex = nextGen.findIndex(p => p.id === plant.parent2.id)
        if (parentIndex !== -1) {
          parentIndices.push(parentIndex)
        }
      }
      
      parentIndices.forEach(parentIndex => {
        connections.push(createConnectionPath(index, parentIndex, currentGen.length, nextGen.length))
      })
    }
  })
  
  return connections
}

const createConnectionPath = (fromIndex, toIndex, fromCount, toCount) => {
  // 计算相对位置
  const fromX = (fromIndex + 0.5) / fromCount * 100
  const toX = (toIndex + 0.5) / toCount * 100
  
  // 创建贝塞尔曲线路径
  const path = `M ${fromX} 0 C ${fromX} 25, ${toX} 25, ${toX} 50`
  
  return {
    path,
    style: {
      left: '0',
      top: '0',
      width: '100%',
      height: '100%'
    }
  }
}

const analyzeGenes = (plant) => {
  if (!props.geneSystem || !plant) return
  
  try {
    const parsed = props.geneSystem.parseGenotype(plant.gene)
    dominantGenes.value = parsed.dominant
    recessiveGenes.value = parsed.recessive
    
    const analysis = []
    const genes = new Set(plant.gene.split(''))
    
    genes.forEach(gene => {
      const geneInfo = {
        symbol: gene,
        name: props.geneSystem.getGeneName(gene),
        type: parsed.dominant.includes(gene) ? '显性' : '隐性'
      }
      analysis.push(geneInfo)
    })
    
    geneAnalysis.value = analysis
  } catch (error) {
    console.error('基因分析失败:', error)
    geneAnalysis.value = []
  }
}

const zoomIn = () => {
  zoomLevel.value = Math.min(maxZoom, zoomLevel.value + 0.1)
}

const zoomOut = () => {
  zoomLevel.value = Math.max(minZoom, zoomLevel.value - 0.1)
}

const resetZoom = () => {
  zoomLevel.value = 1.0
}

const exportTree = () => {
  if (!selectedPlant.value) return
  
  const exportData = {
    selectedPlant: selectedPlant.value,
    pedigree: generationPlants.value,
    analysis: {
      geneAnalysis: geneAnalysis.value,
      dominantGenes: dominantGenes.value,
      recessiveGenes: recessiveGenes.value
    },
    exportedAt: new Date().toISOString()
  }
  
  const dataStr = JSON.stringify(exportData, null, 2)
  const dataBlob = new Blob([dataStr], { type: 'application/json' })
  const url = URL.createObjectURL(dataBlob)
  const link = document.createElement('a')
  link.href = url
  link.download = `pedigree-tree-${Date.now()}.json`
  link.click()
  URL.revokeObjectURL(url)
}

const formatDate = (timestamp) => {
  if (!timestamp) return '未知'
  const date = new Date(timestamp)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}
</script>

<style scoped>
.pedigree-tree-container {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #f8f9fa;
  border-radius: 8px;
  overflow: hidden;
}

.pedigree-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  background: white;
  border-bottom: 1px solid #e9ecef;
}

.pedigree-header h2 {
  margin: 0;
  color: #333;
  font-size: 20px;
}

.controls {
  display: flex;
  gap: 8px;
}

.control-btn {
  padding: 6px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  background: white;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s;
}

.control-btn:hover {
  background: #f5f5f5;
  border-color: #bbb;
}

.pedigree-content {
  flex: 1;
  overflow: auto;
  padding: 20px;
  position: relative;
}

.tree-canvas {
  min-width: 600px;
  transition: transform 0.3s ease;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #666;
}

.empty-icon {
  font-size: 64px;
  display: block;
  margin-top: 20px;
  opacity: 0.5;
}

.tree-visualization {
  position: relative;
}

.generation-labels {
  position: absolute;
  left: -100px;
  top: 0;
  bottom: 0;
  width: 80px;
  display: flex;
  flex-direction: column;
  justify-content: space-around;
}

.generation-label {
  text-align: right;
  padding: 10px 0;
  font-size: 12px;
  color: #666;
}

.generation-label .count {
  font-size: 10px;
  color: #999;
  margin-left: 4px;
}

.tree-rows {
  display: flex;
  flex-direction: column;
  gap: 60px;
  align-items: center;
}

.generation-row {
  display: flex;
  gap: 20px;
  position: relative;
  align-items: center;
}

.plant-node {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  transition: all 0.2s;
  padding: 8px;
  border-radius: 8px;
  min-width: 80px;
}

.plant-node:hover {
  background: #e3f2fd;
  transform: translateY(-2px);
}

.plant-node.selected {
  background: #bbdefb;
  box-shadow: 0 2px 8px rgba(33, 150, 243, 0.3);
}

.plant-node.current {
  border: 2px solid #4caf50;
}

.plant-color {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 2px solid #333;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  margin-bottom: 6px;
  position: relative;
}

.plant-info {
  text-align: center;
  font-size: 11px;
  color: #333;
}

.plant-name {
  display: block;
  font-weight: bold;
  margin-bottom: 2px;
}

.plant-gene {
  display: block;
  font-family: monospace;
  color: #666;
  font-size: 10px;
}

.connection-line {
  position: absolute;
  pointer-events: none;
  z-index: 1;
}

.connection-svg {
  width: 100%;
  height: 100%;
}

.plant-details {
  background: white;
  border-top: 1px solid #e9ecef;
  padding: 20px;
  max-height: 300px;
  overflow-y: auto;
}

.plant-details h3, .plant-details h4 {
  margin: 0 0 15px 0;
  color: #333;
}

.detail-section {
  margin-bottom: 25px;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #f0f0f0;
  font-size: 13px;
}

.detail-item label {
  font-weight: bold;
  color: #555;
}

.color-preview {
  width: 24px;
  height: 24px;
  border-radius: 4px;
  border: 1px solid #ddd;
}

.parent-name {
  color: #333;
}

.parent-gene {
  color: #666;
  font-family: monospace;
  font-size: 11px;
  margin-left: 6px;
}

.analysis-section {
  background: #f8f9fa;
  padding: 15px;
  border-radius: 6px;
}

.gene-breakdown {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 15px;
}

.gene-info {
  background: white;
  padding: 6px 10px;
  border-radius: 4px;
  border: 1px solid #e9ecef;
  font-size: 12px;
}

.gene-symbol {
  font-weight: bold;
  margin-right: 4px;
}

.gene-name {
  margin-right: 4px;
  color: #555;
}

.gene-type {
  font-size: 10px;
  color: #999;
}

.dominance-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: #666;
}

.gene-display {
  font-family: monospace;
  background: #f5f5f5;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 11px;
}
</style>
