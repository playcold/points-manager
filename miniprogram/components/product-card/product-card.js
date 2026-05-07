// components/product-card/product-card.js
const { PRODUCT_CATEGORY_NAMES } = require('../../utils/constants')
const categoryEmojis = {
  card: '🎫',
  badge: '🏅',
  privilege: '👑',
  other: '🎁',
}

Component({
  properties: {
    name: { type: String, value: '' },
    description: { type: String, value: '' },
    icon: { type: String, value: '' },
    category: { type: String, value: 'card' },
    price: { type: Number, value: 0 },
    stock: { type: Number, value: -1 },
    soldCount: { type: Number, value: 0 },
  },

  data: {
    categoryEmoji: '🎫',
    stockText: '',
  },

  observers: {
    'category': function(category) {
      this.setData({ categoryEmoji: categoryEmojis[category] || '🎁' })
    },
    'stock': function(stock) {
      if (stock === -1) {
        this.setData({ stockText: '' })
      } else if (stock <= 0) {
        this.setData({ stockText: '已售罄' })
      } else if (stock <= 10) {
        this.setData({ stockText: `仅剩${stock}` })
      }
    },
  },

  methods: {
    onTap() {
      this.triggerEvent('tap', { product: this.properties })
    },
  },
})
