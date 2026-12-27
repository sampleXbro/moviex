import Link from 'next/link'
export default function NotFound() {
  return (
    <>
      <h1>Страница не найдена</h1>
      <Link className='button' href='/movies/popular/1'>
        К фильмам
      </Link>
    </>
  )
}
