import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import logo from "./assets/FluentoLogo.png";

const favicon = document.querySelector("link[rel='icon']");

if (favicon) {
  favicon.href = logo;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

gsap.to(hero-h1, {
  y: -20,
  opacity: 1,
  duration: 4,
  ease: "power2.out",
  scrollTrigger: {
    trigger: hero-h1,
    start: "top 80%",
    end: "bottom 60%",
    scrub: true,
  },
});