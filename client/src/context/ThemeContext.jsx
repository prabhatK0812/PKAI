// import { createContext, useContext, useEffect, useMemo, useState } from 'react'

// const ThemeContext = createContext(null)

// export const ThemeProvider = ({ children }) => {
//   const [theme, setTheme] = useState(() => {
//     if (typeof window === 'undefined') return 'light'

//     const savedTheme = window.localStorage.getItem('pkai-theme')
//     if (savedTheme === 'dark' || savedTheme === 'light') {
//       return savedTheme
//     }

//     return 'light'
//   })

//   useEffect(() => {
//     document.documentElement.classList.remove('dark', 'light')
//     document.documentElement.classList.add(theme)
//     document.documentElement.setAttribute('data-theme', theme)
//     window.localStorage.setItem('pkai-theme', theme)
//   }, [theme])

//   const toggleTheme = () => {
//     setTheme((prevTheme) => (prevTheme === 'dark' ? 'light' : 'dark'))
//   }

//   const value = useMemo(() => ({ theme, toggleTheme }), [theme])

//   return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
// }

// export const useTheme = () => {
//   const context = useContext(ThemeContext)

//   if (!context) {
//     throw new Error('useTheme must be used inside ThemeProvider')
//   }

//   return context
// }




// React se required hooks import kar rahe hain
// createContext -> Context create karne ke liye, useContext -> Context ki value access karne ke liye, useEffect -> theme change hone par side-effect perform karne ke liye
// useMemo -> context value ko unnecessarily recreate hone se bachane ke liye,  useState -> theme ki current state maintain karne ke liye
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react'

// Ek Theme Context create kar rahe hain
// Iske through application ke kisi bhi component me current theme aur theme toggle function access kar sakte hain
const ThemeContext = createContext(null)

// ThemeProvider ek component hai
// Ye poori application ko theme-related data provide karega
export const ThemeProvider = ({ children }) => {

  // theme state create kar rahe hain
  // Initial value function ke through decide hogi
  const [theme, setTheme] = useState(() => {

    // Ye check karta hai ki code browser me run ho raha hai ya nahi
    // SSR (Server Side Rendering) ke time window available nahi hota
    if (typeof window === 'undefined') {
      return 'light'
    }

    // Browser ke localStorage se previously saved theme nikal rahe hain
    // "pkai-theme" key ke andar theme save hogi
    const savedTheme = window.localStorage.getItem('pkai-theme')

    // Agar localStorage me valid theme mili yani "dark" ya "light" to wahi theme use karenge
    if (savedTheme === 'dark' || savedTheme === 'light') {
      return savedTheme
    }

    // Agar localStorage me theme nahi mili
    // to default theme "light" rakhenge
    return 'light'
  })

  // Ye useEffect tab chalega jab "theme" change hogi
  useEffect(() => {

    // HTML document ke root element se  pehle dark aur light dono classes remove kar rahe hain
    document.documentElement.classList.remove('dark', 'light')

    // Current theme ki class HTML element par add kar rahe hain
    // Example: 1-> theme = "dark"  -> <html class="dark">    2-> theme = "light" -> <html class="light">
    document.documentElement.classList.add(theme)

    // HTML element par data-theme attribute set kar rahe hain
    // Example: <html data-theme="dark">
    document.documentElement.setAttribute('data-theme', theme)

    // Current theme ko localStorage me save kar rahe hain  Taaki page refresh hone ke baad bhi theme same rahe
    window.localStorage.setItem('pkai-theme', theme)

  }, [theme]) // Sirf theme change hone par effect chalega

  // Theme change karne ka function
  const toggleTheme = () => {

    // Previous theme check kar rahe hain
    setTheme((prevTheme) =>

      // Agar current theme dark hai to light kar do
      prevTheme === 'dark'
        // dark -> light
        ? 'light'
        // light -> dark
        : 'dark'
    )
  }

  // Context ke andar jo data/components ko provide karna hai -> uski object bana rahe hain
  // theme -> current theme  ,  toggleTheme -> theme change karne ka function
  const value = useMemo(
    () => ({
      theme,
      toggleTheme
    }),

    // theme change hone par hi value object dobara create hoga
    [theme]
  )

  // ThemeContext.Provider ke through theme aur toggleTheme ko child components tak provide kar rahe hain
  // Example: App ke kisi bhi child component me:  const { theme, toggleTheme } = useTheme()  -> karke access kar sakte hain
  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  )
}

// Custom hook create kar rahe hain, Isse components me ThemeContext use karna easy ho jata hai
export const useTheme = () => {

  // Current ThemeContext ki value nikal rahe hain
  const context = useContext(ThemeContext)

  // Agar useTheme ko ThemeProvider ke bahar use kiya gaya  to context null hoga
  if (!context) {
    // Developer ko clear error message denge
    throw new Error(
      'useTheme must be used inside ThemeProvider'
    )
  }

  // Agar ThemeProvider ke andar use hua hai to theme aur toggleTheme return kar denge
  return context
}