<template>
  <div class="achievement-display">
    <h2>成就系统</h2>
    
    <!-- 成就统计 -->
    <div class="achievement-stats">
      <div class="stat-card">
        <span class="stat-icon">🏆</span>
        <span class="stat-number">{{ unlockedCount }}</span>
        <span class="stat-label">已解锁成就</span>
      </div>
      <div class="stat-card">
        <span class="stat-icon">📊</span>
        <span class="stat-number">{{ totalCount }}</span>
        <span class="stat-label">总成就数</span>
      </div>
      <div class="stat-card">
        <span class="stat-icon">📈</span>
        <span class="stat-number">{{ completionRate }}%</span>
        <span class="stat-label">完成率</span>
      </div>
      <div class="stat-card">
        <span class="stat-icon">🎁</span>
        <span class="stat-number">{{ totalRewards }}</span>
        <span class="stat-label">已获得奖励</span>
      </div>
    </div>

    <!-- 成就分类 -->
    <div class="achievement-filters">
      <button 
        v-for="category in achievementCategories" 
        :key="category.id"
        @click="selectCategory(category.id)"
        :class="{ 'active': selectedCategory === category.id }"
        class="filter-btn"
      >
        <span class="filter-icon">{{ category.icon }}</span>
        <span class="filter-name">{{ category.name }}</span>
        <span class="filter-count">{{ getCategoryCount(category.id) }}</span>
      </button>
    </div>

    <!-- 成就列表 -->
    <div class="achievement-list">
      <div 
        class="achievement-card" 
        v-for="achievement in filteredAchievements" 
        :key="achievement.id"
        :class="{ 'unlocked': achievement.unlocked }"
        @click="viewAchievement(achievement)"
      >
        <div class="achievement-icon">
          <span v-if="achievement.unlocked">{{ achievement.icon }}</span>
          <span v-else class="locked-icon">🔒</span>
        </div>
        <div class="achievement-content">
          <div class="achievement-header">
            <h3>{{ achievement.name }}</h3>
            <span class="achievement-rarity" :class="achievement.rarity">
              {{ rarityName(achievement.rarity) }}
            </span>
          </div>
          <p class="achievement-description">{{ achievement.description }}</p>
          
          <div v-if="!achievement.unlocked" class="achievement-progress">
            <div class="progress-info">
              <span class="progress-text">
                {{ achievement.progress }} / {{ achievement.required }}
              </span>
              <span class="progress-percent">
                {{ achievement.progressPercentage }}%
              </span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" :style="{ width: achievement.progressPercentage + '%' }"></div>
            </div>
          </div>
          
          <div v-if="achievement.unlocked" class="achievement-unlocked">
            <span class="unlocked-date">
              已解锁于第 {{ achievement.completedAt }} 天
            </span>
          </div>
          
          <div class="achievement-rewards">
            <span class="reward-label">奖励:</span>
            <div class="reward-list">
              <span v-for="reward in formatRewards(achievement.rewards)" :key="reward.type">
                {{ reward.icon }}{{ reward.text }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 成就详情模态框 -->
    <div v-if="selectedAchievement" class="modal-backdrop" @click="closeDetail">
      <div class="achievement-detail modal-content" @click.stop>
        <div class="detail-header">
          <h2>{{ selectedAchievement.name }}</h2>
          <span class="detail-rarity" :class="selectedAchievement.rarity">
            {{ rarityName(selectedAchievement.rarity) }}
          </span>
        </div>
        
        <div class="detail-icon">
          <span>{{ selectedAchievement.icon }}</span>
        </div>
        
        <p class="detail-description">{{ selectedAchievement.description }}</p>
        
        <div v-if="selectedAchievement.unlocked" class="detail-unlocked">
          <h3>解锁信息</h3>
          <p>解锁时间: 第 {{ selectedAchievement.completedAt }} 天</p>
          <p>完成用时: {{ calculateCompletionTime(selectedAchievement) }}</p>
        </div>
        
        <div v-else class="detail-progress">
          <h3>完成进度</h3>
          <div class="progress-large">
            <div class="progress-text">
              {{ selectedAchievement.progress }} / {{ selectedAchievement.required }}
            </div>
            <div class="progress-bar">
              <div class="progress-fill" :style="{ width: selectedAchievement.progressPercentage + '%' }"></div>
            </div>
            <div class="progress-tips">
              <h4>完成提示:</h4>
              <ul>
                <li v-for="tip in getCompletionTips(selectedAchievement)" :key="tip">
                  {{ tip }}
                </li>
              </ul>
            </div>
          </div>
        </div>
        
        <div class="detail-rewards">
          <h3>奖励内容</h3>
          <div class="reward-grid">
            <div 
              class="reward-item" 
              v-for="reward in formatRewards(selectedAchievement.rewards)" 
              :key="reward.type"
            >
              <span class="reward-icon">{{ reward.icon }}</span>
              <div class="reward-info">
                <span class="reward-name">{{ reward.text }}</span>
                <span class="reward-description">{{ reward.description }}</span>
              </div>
            </div>
          </div>
        </div>
        
        <button @click="closeDetail" class="modal-btn">关闭</button>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-if="filteredAchievements.length === 0" class="empty-state">
      <span class="empty-icon">📭</span>
      <p>该分类下暂无成就</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject } from 'vue'

const props = defineProps({
  achievements: {
    type: Array,
    required: true
  },
  dayCount: {
    type: Number,
    default: 0
  }
})

const selectedCategory = ref('all')
const selectedAchievement = ref(null)

// 计算属性
const unlockedCount = computed(() => {
  return props.achievements.filter(a => a.unlocked).length
})

const totalCount = computed(() => {
  return props.achievements.length
})

const completionRate = computed(() => {
  if (totalCount.value === 0) return 0
  return Math.round((unlockedCount.value / totalCount.value) * 100)
})

const totalRewards = computed(() => {
  return props.achievements.reduce((sum, achievement) => {
    if (achievement.unlocked) {
      return sum + Object.keys(achievement.rewards || {}).length
    }
    return sum
  }, 0)
})

const filteredAchievements = computed(() => {
  if (selectedCategory.value === 'all') {
    return props.achievements
  }
  
  return props.achievements.filter(achievement => {
    return achievement.category === selectedCategory.value
  })
})

// 方法
function selectCategory(categoryId) {
  selectedCategory.value = categoryId
}

function viewAchievement(achievement) {
  selectedAchievement.value = achievement
}

function closeDetail() {
  selectedAchievement.value = null
}

function getCategoryCount(categoryId) {
  if (categoryId === 'all') {
    return props.achievements.length
  }
  
  return props.achievements.filter(achievement => {
    return achievement.category === categoryId
  }).length
}

function rarityName(rarity) {
  const names = {
    common: '普通',
    uncommon: '稀有',
    rare: '罕见',
    epic: '史诗',
    legendary: '传奇'
  }
  return names[rarity] || '普通'
}

function formatRewards(rewards) {
  if (!rewards) return []
  
  const formatted = []
  
  // 资源奖励
  if (rewards.resources) {
    Object.entries(rewards.resources).forEach(([type, amount]) => {
      formatted.push({
        type: 'resource',
        icon: resourceIcon(type),
        text: `${amount} ${resourceName(type)}`,
        description: `获得 ${amount} 个 ${resourceName(type)}`
      })
    })
  }
  
  // 种子奖励
  if (rewards.seeds) {
    Object.entries(rewards.seeds).forEach(([seedType, count]) => {
      formatted.push({
        type: 'seed',
        icon: '🌰',
        text: `${count} 个 ${seedName(seedType)} 种子`,
        description: `获得 ${count} 个 ${seedName(seedType)} 种子`
      })
    })
  }
  
  // 解锁功能
  if (rewards.unlocks) {
    rewards.unlocks.forEach(unlock => {
      formatted.push({
        type: 'unlock',
        icon: '🔓',
        text: `解锁 ${unlockName(unlock)}`,
        description: `解锁新功能: ${unlockName(unlock)}`
      })
    })
  }
  
  return formatted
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

function seedName(typeId) {
  const names = {
    1: '红色花',
    2: '黄色花',
    3: '蓝色花',
    4: '橙色花',
    5: '紫色花',
    6: '绿色花',
    7: '黑色花',
    8: '白色花',
    9: '彩虹花',
    10: '金色花'
  }
  return names[typeId] || '未知花卉'
}

function unlockName(unlock) {
  const names = {
    advanced_pollination: '高级授粉',
    genetic_engineering: '基因工程',
    greenhouse: '温室',
    hybrid_tech: '杂交技术',
    season_adaptation: '季节适应'
  }
  return names[unlock] || unlock
}

function calculateCompletionTime(achievement) {
  if (!achievement.unlocked || !achievement.completedAt) return 'N/A'
  return `${achievement.completedAt} 天`
}

function getCompletionTips(achievement) {
  // 根据成就类型提供不同的完成提示
  const tips = {
    'plant_growth': [
      '确保植物得到足够的水和肥料',
      '在合适的季节种植对应的花卉',
      '使用加速生长的道具'
    ],
    'pollination': [
      '选择开花阶段的植物进行授粉',
      '尝试不同的基因组合',
      '使用授粉成功率加成道具'
    ],
    'resource_collection': [
      '定期收集自然资源',
      '制作高级资源采集工具',
      '升级资源存储设施'
    ],
    'pest_control': [
      '及时使用农药或瓢虫',
      '保持生态平衡',
      '种植抗病虫害的植物'
    ],
    'season_mastery': [
      '了解每个季节的特点',
      '种植适应当前季节的植物',
      '利用季节效果获得优势'
    ]
  }
  
  return tips[achievement.type] || [
    '按照成就描述完成相应任务',
    '注意积累相关资源和经验',
    '多尝试不同的游戏玩法'
  ]
}

// 数据
const achievementCategories = [
  { id: 'all', name: '全部', icon: '📋' },
  { id: 'plant', name: '植物', icon: '🌱' },
  { id: 'pollination', name: '授粉', icon: '🌸' },
  { id: 'resource', name: '资源', icon: '💧' },
  { id: 'season', name: '季节', icon: '🍂' },
  { id: 'ecosystem', name: '生态', icon: '🌍' }
]
</script>

<style scoped>
.achievement-display {
  padding: 1rem;
}

.achievement-display h2 {
  margin: 0 0 1.5rem 0;
  color: #2c3e50;
}

.achievement-stats {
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

.achievement-filters {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
  overflow-x: auto;
  padding-bottom: 0.5rem;
}

.filter-btn {
  background: #e9ecef;
  color: #666;
  border: none;
  padding: 0.6rem 1rem;
  border-radius: 20px;
  cursor: pointer;
  font-size: 0.9rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.3s;
  white-space: nowrap;
}

.filter-btn:hover {
  background: #dee2e6;
}

.filter-btn.active {
  background: #3498db;
  color: white;
}

.filter-icon {
  font-size: 1.1rem;
}

.filter-name {
  font-weight: 500;
}

.filter-count {
  background: rgba(255,255,255,0.2);
  padding: 0.1rem 0.4rem;
  border-radius: 10px;
  font-size: 0.8rem;
}

.achievement-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-height: 70vh;
  overflow-y: auto;
  padding-right: 0.5rem;
}

.achievement-card {
  background: #f8f9fa;
  border-radius: 12px;
  padding: 1rem;
  cursor: pointer;
  transition: all 0.3s;
  border-left: 4px solid #dee2e6;
}

.achievement-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}

.achievement-card.unlocked {
  background: rgba(46, 204, 113, 0.05);
  border-left-color: #2ecc71;
}

.achievement-icon {
  font-size: 2rem;
  margin-bottom: 1rem;
}

.locked-icon {
  opacity: 0.3;
}

.achievement-content {
  flex: 1;
}

.achievement-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0.5rem;
}

.achievement-header h3 {
  margin: 0;
  color: #2c3e50;
  font-size: 1.1rem;
}

.achievement-rarity {
  background: #e9ecef;
  padding: 0.2rem 0.6rem;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 500;
  color: #666;
}

.achievement-rarity.common {
  background: #2ecc71;
  color: white;
}

.achievement-rarity.uncommon {
  background: #3498db;
  color: white;
}

.achievement-rarity.rare {
  background: #9b59b6;
  color: white;
}

.achievement-rarity.epic {
  background: #f39c12;
  color: white;
}

.achievement-rarity.legendary {
  background: #e74c3c;
  color: white;
}

.achievement-description {
  color: #666;
  line-height: 1.6;
  margin: 0 0 1rem 0;
  font-size: 0.9rem;
}

.achievement-progress {
  margin-top: 1rem;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
  font-size: 0.9rem;
  color: #666;
}

.progress-bar {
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

.achievement-unlocked {
  margin-top: 0.5rem;
  font-size: 0.8rem;
  color: #27ae60;
}

.achievement-rewards {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #e9ecef;
}

.reward-label {
  font-weight: 500;
  color: #666;
  margin-right: 0.5rem;
}

.reward-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.reward-list span {
  background: #e9ecef;
  padding: 0.2rem 0.6rem;
  border-radius: 12px;
  font-size: 0.8rem;
  color: #666;
}

.empty-state {
  text-align: center;
  padding: 3rem 1rem;
  color: #666;
}

.empty-icon {
  font-size: 3rem;
  display: block;
  margin-bottom: 1rem;
}

/* 成就详情模态框 */
.achievement-detail {
  max-width: 600px;
  max-height: 80vh;
  overflow-y: auto;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.detail-header h2 {
  margin: 0;
  color: #2c3e50;
}

.detail-rarity {
  background: #e9ecef;
  padding: 0.4rem 1rem;
  border-radius: 20px;
  font-size: 0.9rem;
  font-weight: 500;
  color: white;
}

.detail-icon {
  text-align: center;
  font-size: 4rem;
  margin-bottom: 1.5rem;
}

.detail-description {
  color: #666;
  line-height: 1.6;
  margin: 0 0 2rem 0;
  font-size: 1rem;
}

.detail-unlocked, .detail-progress {
  margin-bottom: 2rem;
  padding: 1rem;
  background: #f8f9fa;
  border-radius: 8px;
}

.detail-unlocked h3, .detail-progress h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.detail-unlocked p {
  margin: 0.5rem 0;
  color: #666;
}

.progress-tips ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.progress-tips li {
  padding: 0.3rem 0;
  color: #666;
  position: relative;
  padding-left: 1.5rem;
}

.progress-tips li::before {
  content: '💡';
  position: absolute;
  left: 0;
}

.detail-rewards h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.reward-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.reward-item {
  background: #f8f9fa;
  padding: 1rem;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 1rem;
}

.reward-icon {
  font-size: 1.5rem;
}

.reward-info {
  flex: 1;
}

.reward-name {
  display: block;
  font-weight: 500;
  color: #2c3e50;
  margin-bottom: 0.2rem;
}

.reward-description {
  display: block;
  font-size: 0.8rem;
  color: #666;
}

@media (max-width: 768px) {
  .achievement-stats {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .reward-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .achievement-stats {
    grid-template-columns: 1fr;
  }
}
</style>
