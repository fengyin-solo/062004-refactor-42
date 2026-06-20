<template>
  <div class="save-manager">
    <h2>存档管理</h2>
    
    <!-- 存档状态 -->
    <div class="save-status">
      <div class="status-card">
        <span class="status-icon">💾</span>
        <div class="status-info">
          <h3>自动保存</h3>
          <span class="status-text" :class="autoSaveEnabled ? 'enabled' : 'disabled'">
            {{ autoSaveEnabled ? '已启用' : '已禁用' }}
          </span>
        </div>
        <button @click="toggleAutoSave" class="toggle-btn">
          {{ autoSaveEnabled ? '关闭' : '开启' }}
        </button>
      </div>
      <div class="status-card">
        <span class="status-icon">📅</span>
        <div class="status-info">
          <h3>上次保存</h3>
          <span class="status-text">
            {{ lastSaveTime }}
          </span>
        </div>
        <button @click="quickSave" class="save-btn">
          快速保存
        </button>
      </div>
    </div>

    <!-- 存档列表 -->
    <div class="save-slots">
      <h3>存档槽位</h3>
      <div class="save-grid">
        <div 
          class="save-slot" 
          v-for="(save, index) in saveSlots" 
          :key="index"
          :class="{ 'empty': !save.data, 'active': currentSaveSlot === index }"
        >
          <div class="save-header">
            <span class="save-number">存档 {{ index + 1 }}</span>
            <div class="save-actions">
              <button 
                v-if="save.data"
                @click="loadSave(index)"
                class="action-btn load-btn"
                title="加载存档"
              >
                📂
              </button>
              <button 
                v-if="save.data"
                @click="overwriteSave(index)"
                class="action-btn save-btn"
                title="覆盖存档"
              >
                💾
              </button>
              <button 
                v-if="save.data"
                @click="deleteSave(index)"
                class="action-btn delete-btn"
                title="删除存档"
              >
                🗑️
              </button>
            </div>
          </div>
          
          <div v-if="save.data" class="save-content">
            <div class="save-info">
              <span class="save-day">第 {{ save.data.dayCount }} 天</span>
              <span class="save-season">{{ seasonName(save.data.season) }}</span>
            </div>
            <div class="save-stats">
              <div class="stat-item">
                <span class="stat-icon">🌱</span>
                <span class="stat-text">{{ save.data.totalPlants }} 株植物</span>
              </div>
              <div class="stat-item">
                <span class="stat-icon">🏆</span>
                <span class="stat-text">{{ save.data.unlockedAchievements }} 个成就</span>
              </div>
              <div class="stat-item">
                <span class="stat-icon">🎨</span>
                <span class="stat-text">{{ save.data.unlockedFlowers }} 种花卉</span>
              </div>
            </div>
            <div class="save-date">
              <small>保存于: {{ formatSaveDate(save.timestamp) }}</small>
            </div>
          </div>
          
          <div v-else class="empty-save">
            <span class="empty-icon">📭</span>
            <p>空存档槽位</p>
            <button @click="newSave(index)" class="new-save-btn">
              新建存档
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 存档操作 -->
    <div class="save-operations">
      <h3>高级操作</h3>
      <div class="operation-grid">
        <button @click="exportSave" class="operation-btn">
          <span class="btn-icon">📤</span>
          <span class="btn-text">导出存档</span>
          <span class="btn-desc">导出为 JSON 文件</span>
        </button>
        <button @click="importSave" class="operation-btn">
          <span class="btn-icon">📥</span>
          <span class="btn-text">导入存档</span>
          <span class="btn-desc">从 JSON 文件导入</span>
        </button>
        <button @click="createBackup" class="operation-btn">
          <span class="btn-icon">📦</span>
          <span class="btn-text">创建备份</span>
          <span class="btn-desc">创建存档备份</span>
        </button>
        <button @click="manageBackups" class="operation-btn">
          <span class="btn-icon">🗄️</span>
          <span class="btn-text">管理备份</span>
          <span class="btn-desc">查看和恢复备份</span>
        </button>
      </div>
    </div>

    <!-- 备份管理 -->
    <div v-if="showBackupManager" class="backup-manager">
      <div class="backup-header">
        <h3>备份管理</h3>
        <button @click="closeBackupManager" class="close-btn">×</button>
      </div>
      
      <div v-if="backups.length === 0" class="empty-backups">
        <span class="empty-icon">📭</span>
        <p>暂无备份文件</p>
      </div>
      
      <div v-else class="backup-list">
        <div 
          class="backup-item" 
          v-for="(backup, index) in backups" 
          :key="index"
        >
          <div class="backup-info">
            <span class="backup-name">{{ backup.name }}</span>
            <span class="backup-date">{{ formatSaveDate(backup.timestamp) }}</span>
            <span class="backup-size">{{ formatFileSize(backup.size) }}</span>
          </div>
          <div class="backup-actions">
            <button @click="restoreBackup(backup)" class="restore-btn">
              恢复
            </button>
            <button @click="deleteBackup(backup)" class="delete-btn">
              删除
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 文件输入（隐藏） -->
    <input 
      ref="fileInput" 
      type="file" 
      accept=".json" 
      style="display: none;"
      @change="handleFileImport"
    />

    <!-- 确认对话框 -->
    <div v-if="confirmDialog" class="modal-backdrop" @click="closeConfirm">
      <div class="confirm-dialog modal-content" @click.stop>
        <h3>{{ confirmTitle }}</h3>
        <p>{{ confirmMessage }}</p>
        <div class="confirm-actions">
          <button @click="closeConfirm" class="modal-btn cancel-btn">
            取消
          </button>
          <button @click="confirmAction" class="modal-btn confirm-btn">
            {{ confirmButtonText }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  currentSaveData: {
    type: Object,
    default: null
  },
  currentSaveSlot: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits([
  'save-game',
  'load-game',
  'new-game',
  'delete-save',
  'export-save',
  'import-save'
])

// 状态
const autoSaveEnabled = ref(true)
const lastSaveTime = ref('从未保存')
const saveSlots = ref([])
const backups = ref([])
const showBackupManager = ref(false)
const confirmDialog = ref(false)
const confirmTitle = ref('')
const confirmMessage = ref('')
const confirmButtonText = ref('确认')
const confirmCallback = ref(null)
const fileInput = ref(null)

// 初始化
onMounted(() => {
  loadSaveSlots()
  loadBackups()
  updateLastSaveTime()
})

// 方法
function loadSaveSlots() {
  // 从本地存储加载存档槽位
  const slots = []
  for (let i = 0; i < 5; i++) {
    const saveData = localStorage.getItem(`save_slot_${i}`)
    if (saveData) {
      try {
        const parsedData = JSON.parse(saveData)
        slots.push({
          data: parsedData,
          timestamp: Date.now()
        })
      } catch (e) {
        slots.push({ data: null, timestamp: null })
      }
    } else {
      slots.push({ data: null, timestamp: null })
    }
  }
  saveSlots.value = slots
}

function loadBackups() {
  // 加载备份存档
  const backupList = localStorage.getItem('save_backups') || '[]'
  try {
    backups.value = JSON.parse(backupList)
  } catch (e) {
    backups.value = []
  }
}

function updateLastSaveTime() {
  const lastSave = localStorage.getItem('last_save_time')
  if (lastSave) {
    lastSaveTime.value = formatDateTime(parseInt(lastSave))
  } else {
    lastSaveTime.value = '从未保存'
  }
}

function toggleAutoSave() {
  autoSaveEnabled.value = !autoSaveEnabled.value
  localStorage.setItem('auto_save_enabled', autoSaveEnabled.value)
}

// 移除重复的 quickSave 函数

function newSave(slotIndex) {
  showConfirm(
    '创建新游戏',
    `确定要在存档槽位 ${slotIndex + 1} 中创建新游戏吗？这将覆盖现有的存档。`,
    '创建',
    () => {
      emit('new-game', slotIndex)
      setTimeout(() => {
        loadSaveSlots()
      }, 100)
    }
  )
}

function loadSave(slotIndex) {
  const save = saveSlots.value[slotIndex]
  if (!save.data) return
  
  showConfirm(
    '加载存档',
    `确定要加载存档槽位 ${slotIndex + 1} 吗？当前进度将被覆盖。`,
    '加载',
    () => {
      emit('load-game', slotIndex)
    }
  )
}

function overwriteSave(slotIndex) {
  showConfirm(
    '覆盖存档',
    `确定要覆盖存档槽位 ${slotIndex + 1} 吗？现有存档将被替换。`,
    '覆盖',
    () => {
      emit('save-game', slotIndex)
      setTimeout(() => {
        loadSaveSlots()
        updateLastSaveTime()
      }, 100)
    }
  )
}

function deleteSave(slotIndex) {
  showConfirm(
    '删除存档',
    `确定要删除存档槽位 ${slotIndex + 1} 吗？此操作无法撤销。`,
    '删除',
    () => {
      emit('delete-save', slotIndex)
      setTimeout(() => {
        loadSaveSlots()
      }, 100)
    }
  )
}

function exportSave() {
  emit('export-save')
}

function importSave() {
  fileInput.value?.click()
}

function handleFileImport(event) {
  const file = event.target.files?.[0]
  if (!file) return
  
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const saveData = JSON.parse(e.target.result)
      emit('import-save', saveData)
      showConfirm(
        '导入成功',
        '存档已成功导入，是否立即加载？',
        '加载',
        () => {
          // 可以在这里添加加载逻辑
        }
      )
    } catch (error) {
      showConfirm(
        '导入失败',
        '无法解析存档文件，请确保文件格式正确。',
        '确定'
      )
    }
  }
  reader.readAsText(file)
  
  // 重置文件输入
  event.target.value = ''
}

function createBackup() {
  if (!props.currentSaveData) {
    showConfirm('错误', '没有可备份的游戏数据', '确定')
    return
  }
  
  const backup = {
    id: Date.now().toString(),
    name: `备份_${new Date().toLocaleDateString()}`,
    timestamp: Date.now(),
    data: props.currentSaveData,
    size: JSON.stringify(props.currentSaveData).length
  }
  
  backups.value.unshift(backup)
  localStorage.setItem('save_backups', JSON.stringify(backups.value))
  
  showConfirm(
    '备份成功',
    '已创建游戏数据备份',
    '确定'
  )
}

function restoreBackup(backup) {
  showConfirm(
    '恢复备份',
    `确定要恢复备份 "${backup.name}" 吗？当前进度将被覆盖。`,
    '恢复',
    () => {
      emit('import-save', backup.data)
    }
  )
}

function deleteBackup(backup) {
  showConfirm(
    '删除备份',
    `确定要删除备份 "${backup.name}" 吗？此操作无法撤销。`,
    '删除',
    () => {
      const index = backups.value.findIndex(b => b.id === backup.id)
      if (index !== -1) {
        backups.value.splice(index, 1)
        localStorage.setItem('save_backups', JSON.stringify(backups.value))
      }
    }
  )
}

function manageBackups() {
  loadBackups()
  showBackupManager.value = true
}

function closeBackupManager() {
  showBackupManager.value = false
}

function showConfirm(title, message, buttonText = '确定', callback = null) {
  confirmTitle.value = title
  confirmMessage.value = message
  confirmButtonText.value = buttonText
  confirmCallback.value = callback
  confirmDialog.value = true
}

function closeConfirm() {
  confirmDialog.value = false
}

function confirmAction() {
  confirmCallback.value?.()
  closeConfirm()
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

function formatSaveDate(timestamp) {
  if (!timestamp) return '无'
  return formatDateTime(timestamp)
}

function formatDateTime(timestamp) {
  const date = new Date(timestamp)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 移除重复的 quickSave 函数
</script>

<style scoped>
.save-manager {
  padding: 1rem;
}

.save-manager h2 {
  margin: 0 0 1.5rem 0;
  color: #2c3e50;
}

.save-status {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1rem;
  margin-bottom: 2rem;
}

.status-card {
  background: white;
  border-radius: 12px;
  padding: 1rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  display: flex;
  align-items: center;
  gap: 1rem;
}

.status-icon {
  font-size: 2rem;
}

.status-info {
  flex: 1;
}

.status-info h3 {
  margin: 0 0 0.2rem 0;
  color: #2c3e50;
  font-size: 1.1rem;
}

.status-text {
  color: #666;
  font-size: 0.9rem;
}

.status-text.enabled {
  color: #2ecc71;
}

.status-text.disabled {
  color: #e74c3c;
}

.toggle-btn, .save-btn {
  background: #3498db;
  color: white;
  border: none;
  padding: 0.6rem 1.2rem;
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: background 0.3s;
}

.toggle-btn:hover, .save-btn:hover {
  background: #2980b9;
}

.save-btn {
  background: #2ecc71;
}

.save-btn:hover {
  background: #27ae60;
}

.save-slots h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.save-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
  margin-bottom: 2rem;
}

.save-slot {
  background: white;
  border-radius: 12px;
  padding: 1rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  transition: all 0.3s;
  border: 2px solid transparent;
}

.save-slot:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}

.save-slot.active {
  border-color: #3498db;
}

.save-slot.empty {
  text-align: center;
  padding: 2rem 1rem;
}

.save-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.save-number {
  font-weight: 500;
  color: #2c3e50;
}

.save-actions {
  display: flex;
  gap: 0.3rem;
}

.action-btn {
  background: #e9ecef;
  border: none;
  width: 30px;
  height: 30px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.3s;
}

.action-btn:hover {
  background: #dee2e6;
}

.load-btn:hover {
  background: #3498db;
  color: white;
}

.save-btn:hover {
  background: #2ecc71;
  color: white;
}

.delete-btn:hover {
  background: #e74c3c;
  color: white;
}

.save-content {
  color: #666;
}

.save-info {
  display: flex;
  gap: 1rem;
  margin-bottom: 1rem;
  font-size: 0.9rem;
}

.save-day, .save-season {
  background: #f1f3f4;
  padding: 0.3rem 0.8rem;
  border-radius: 12px;
}

.save-stats {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9rem;
}

.stat-icon {
  font-size: 1.1rem;
}

.save-date {
  font-size: 0.8rem;
  color: #999;
}

.empty-save .empty-icon {
  font-size: 3rem;
  display: block;
  margin-bottom: 1rem;
  color: #bdc3c7;
}

.empty-save p {
  color: #666;
  margin: 0 0 1.5rem 0;
}

.new-save-btn {
  background: #3498db;
  color: white;
  border: none;
  padding: 0.8rem 1.5rem;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1rem;
  transition: background 0.3s;
}

.new-save-btn:hover {
  background: #2980b9;
}

.save-operations h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.operation-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-bottom: 2rem;
}

.operation-btn {
  background: white;
  border: 2px solid #e9ecef;
  border-radius: 12px;
  padding: 1.5rem 1rem;
  cursor: pointer;
  text-align: center;
  transition: all 0.3s;
}

.operation-btn:hover {
  border-color: #3498db;
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}

.btn-icon {
  font-size: 2rem;
  display: block;
  margin-bottom: 0.5rem;
}

.btn-text {
  display: block;
  font-weight: 500;
  color: #2c3e50;
  margin-bottom: 0.3rem;
}

.btn-desc {
  display: block;
  font-size: 0.8rem;
  color: #666;
}

.backup-manager {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: white;
  z-index: 1000;
  padding: 1rem;
  overflow-y: auto;
}

.backup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.backup-header h3 {
  margin: 0;
  color: #2c3e50;
}

.close-btn {
  background: #e9ecef;
  border: none;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 1.2rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-backups {
  text-align: center;
  padding: 3rem 1rem;
  color: #666;
}

.backup-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.backup-item {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.backup-info {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.backup-name {
  font-weight: 500;
  color: #2c3e50;
}

.backup-date, .backup-size {
  font-size: 0.8rem;
  color: #666;
}

.backup-actions {
  display: flex;
  gap: 0.5rem;
}

.restore-btn, .delete-btn {
  background: #3498db;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.9rem;
}

.delete-btn {
  background: #e74c3c;
}

.confirm-dialog h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.confirm-dialog p {
  color: #666;
  line-height: 1.6;
  margin: 0 0 1.5rem 0;
}

.confirm-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
}

.confirm-btn {
  background: #3498db;
}

.cancel-btn {
  background: #e9ecef;
  color: #666;
}

@media (max-width: 768px) {
  .save-status {
    grid-template-columns: 1fr;
  }
  
  .save-grid {
    grid-template-columns: 1fr;
  }
  
  .operation-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .backup-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }
  
  .backup-actions {
    width: 100%;
    justify-content: flex-end;
  }
}

@media (max-width: 480px) {
  .operation-grid {
    grid-template-columns: 1fr;
  }
}
</style>
