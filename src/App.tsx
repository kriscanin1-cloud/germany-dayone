import { lazy, Suspense, useState } from 'react'
import { createHashRouter, Navigate, RouterProvider, useSearchParams } from 'react-router-dom'
import { Layout } from './components/Layout'
import { shouldOfferInstall } from './lib/install'
import { load } from './lib/storage'
import { ErrorScreen } from './screens/ErrorScreen'
import { TaskDetail } from './screens/TaskDetail'
import { Timeline } from './screens/Timeline'
import { Welcome } from './screens/Welcome'

// Screens people do not open on every visit load on demand; the plan, a task card and the shell stay in the first download.
const Install = lazy(() => import('./screens/Install').then((m) => ({ default: m.Install })))
const Me = lazy(() => import('./screens/Me').then((m) => ({ default: m.Me })))
const CityGuide = lazy(() => import('./screens/CityGuide').then((m) => ({ default: m.CityGuide })))
const About = lazy(() => import('./screens/About').then((m) => ({ default: m.About })))
const Onboarding = lazy(() => import('./screens/Onboarding').then((m) => ({ default: m.Onboarding })))
const NewMeetup = lazy(() => import('./screens/NewMeetup').then((m) => ({ default: m.NewMeetup })))
const People = lazy(() => import('./screens/People').then((m) => ({ default: m.People })))
const Personalise = lazy(() => import('./screens/Personalise').then((m) => ({ default: m.Personalise })))
const Topics = lazy(() => import('./screens/Topics').then((m) => ({ default: m.Topics })))
const TopicPage = lazy(() => import('./screens/Topics').then((m) => ({ default: m.TopicPage })))
const Entitled = lazy(() => import('./screens/Entitled').then((m) => ({ default: m.Entitled })))
const Search = lazy(() => import('./screens/Search').then((m) => ({ default: m.Search })))
const Glossary = lazy(() => import('./screens/Glossary').then((m) => ({ default: m.Glossary })))

/** Decided on every visit, not once at start-up: after onboarding "/" goes to the plan. */
function Start() {
  const saved = load()
  // on a phone browser, the very first screen is “put Day One on your home screen”
  const [askInstall, setAskInstall] = useState(() => !saved.install && shouldOfferInstall())
  if (saved.profile) return <Navigate to="/plan" replace />
  if (askInstall) return <Install onDone={() => setAskInstall(false)} />
  return <Welcome />
}

/** Old links and home-screen shortcuts: /timeline was the plan, /timeline?view=discover was Discover. */
function LegacyTimeline() {
  const [params] = useSearchParams()
  const discover = params.get('view') === 'discover'
  const keep = new URLSearchParams(params)
  keep.delete('view')
  const rest = keep.toString()
  return <Navigate to={`${discover ? '/discover' : '/plan'}${rest ? `?${rest}` : ''}`} replace />
}

// HashRouter-style URLs (/#/plan) because GitHub Pages cannot serve SPA routes.
const router = createHashRouter([
  { path: '/', element: <Start />, errorElement: <ErrorScreen /> },
  { path: '/install', element: <Install />, errorElement: <ErrorScreen /> },
  { path: '/onboarding', element: <Onboarding />, errorElement: <ErrorScreen /> },
  {
    element: <Layout />,
    errorElement: <ErrorScreen />,
    children: [
      { path: '/plan', element: <Timeline view="todo" /> },
      { path: '/discover', element: <Timeline view="discover" /> },
      { path: '/timeline', element: <LegacyTimeline /> },
      { path: '/topics', element: <Topics /> },
      { path: '/topics/:id', element: <TopicPage /> },
      { path: '/task/:id', element: <TaskDetail /> },
      { path: '/entitled', element: <Entitled /> },
      { path: '/people', element: <People /> },
      { path: '/people/new', element: <NewMeetup /> },
      { path: '/me', element: <Me /> },
      { path: '/about', element: <About /> },
      { path: '/discover/personalise', element: <Personalise /> },
      { path: '/discover/city', element: <CityGuide /> },
      { path: '/glossary', element: <Glossary /> },
      { path: '/search', element: <Search /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])

export default function App() {
  return (
    <Suspense fallback={null}>
      <RouterProvider router={router} />
    </Suspense>
  )
}
