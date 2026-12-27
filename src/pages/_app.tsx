import '../common/styles/globals.css'
import type { AppProps } from 'next/app'
import MainLayout from '../common/components/MainLayout'
import { AccountProvider } from '../common/components/Account'

export default function App({ Component, pageProps }: AppProps) {
  return (
    <AccountProvider>
      <MainLayout>
        <Component {...pageProps} />
      </MainLayout>
    </AccountProvider>
  )
}
