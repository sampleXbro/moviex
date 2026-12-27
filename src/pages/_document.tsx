import { Html, Head, Main, NextScript } from 'next/document'

export default function Document() {
  return (
    <Html lang='ru'>
      <Head>
        <meta name='theme-color' content='#ff9800' />
        <link rel='icon' href='/icon.svg' type='image/svg+xml' />
        <link rel='preconnect' href='https://image.tmdb.org' />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
