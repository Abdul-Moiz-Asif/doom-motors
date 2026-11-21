import { createContext, useContext, useState } from 'react'

const CartContext = createContext(null)
const CART_KEY = 'doom-cart'

function readCart() {
  try {
    const cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]')
    return Array.isArray(cart) ? cart : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart)

  const save = (next) => {
    setItems(next)
    localStorage.setItem(CART_KEY, JSON.stringify(next))
  }
  const addToCart = (product, quantity = 1) => {
    save(items.some((item) => item._id === product._id)
      ? items.map((item) => item._id === product._id ? { ...item, quantity: item.quantity + quantity } : item)
      : [...items, { ...product, quantity }])
  }
  const removeFromCart = (productId) => save(items.filter((item) => item._id !== productId))
  const updateQty = (productId, quantity) => {
    if (quantity < 1) return removeFromCart(productId)
    save(items.map((item) => item._id === productId ? { ...item, quantity } : item))
  }
  const clearCart = () => save([])
  const cartCount = items.reduce((total, item) => total + item.quantity, 0)
  const cartSubtotal = items.reduce((total, item) => total + item.price * item.quantity, 0)

  const value = { items, addToCart, removeFromCart, updateQty, clearCart, cartCount, cartSubtotal }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used within CartProvider')
  return context
}
