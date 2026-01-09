import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { ConfigProvider, App as AntApp } from 'antd'
import { store } from './store'
import AppRoot from './App'
import './index.css'

// Ant Design theme configuration
const theme = {
  token: {
    colorPrimary: '#22c55e',
    colorSuccess: '#22c55e',
    colorBgContainer: '#1e293b',
    colorBgElevated: '#334155',
    colorBgLayout: '#0f172a',
    colorText: '#f1f5f9',
    colorTextSecondary: '#94a3b8',
    colorBorder: '#475569',
    borderRadius: 12,
    fontFamily: "'DM Sans', system-ui, sans-serif"
  },
  components: {
    Button: {
      primaryShadow: '0 0 20px rgba(34, 197, 94, 0.3)',
    },
    Modal: {
      contentBg: '#1e293b',
      headerBg: '#1e293b',
    },
    Input: {
      activeBorderColor: '#22c55e',
      hoverBorderColor: '#4ade80'
    }
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <ConfigProvider theme={theme}>
        <AntApp>
          <BrowserRouter>
            <AppRoot />
          </BrowserRouter>
        </AntApp>
      </ConfigProvider>
    </Provider>
  </React.StrictMode>,
)
