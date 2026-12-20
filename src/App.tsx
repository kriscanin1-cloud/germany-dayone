import { useState } from 'react'
import { createHashRouter, Navigate, RouterProvider } from 'react-router-dom'
import { Layout } from './components/Layout'
import { shouldOfferInstall } from './lib/install'
import { load } from './lib/storage'
import { Install } from './screens/Install'
import { Me } from './screens/Me'
import { CityGuide } from './screens/CityGuide'
import { About } from './screens/About'
import { Onboarding } from './screens/Onboarding'
import { NewMeetup } from './screens/NewMeetup'
import { People } from './screens/People'
import { Personalise } from './screens/Personalise'
import { Entitled } from './screens/Entitled'
import { ErrorScreen } from './screens/ErrorScreen'
import { Glossary } from './screens/Glossary'
import { TaskDetail } from './screens/TaskDetail'
import { Timeline } from './screens/Timeline'
import { Welcome } from './screens/Welcome'

/** Decided on every visit, not once at start-up: after onboarding "/" goes to the plan. */
function Start() {
  const saved = load()
  // on a phone browser, the very first screen is “put Day One on your home screen”
  const [askInstall, setAskInstall] = useState(() => !saved.install && shouldOfferInstall())
  if (saved.profile) return <Navigate to="/timeline" replace />
  if (askInstall) return <Install onDone={() => setAskInstall(false)} />
  return <Welcome />
}

// HashRouter-style URLs (/#/timeline) because GitHub Pages cannot serve SPA routes.
const router = createHashRouter([
  { path: '/', element: <Start />, errorElement: <ErrorScreen /> },
  { path: '/install', element: <Install />, errorElement: <ErrorScreen /> },
  { path: '/onboarding', element: <Onboarding />, errorElement: <ErrorScreen /> },
  {
    element: <Layout />,
    errorElement: <ErrorScreen />,
    children: [
      { path: '/timeline', element: <Timeline /> },
      { path: '/task/:id', element: <TaskDetail /> },
      { path: '/entitled', element: <Entitled /> },
      { path: '/people', element: <People /> },
      { path: '/people/new', element: <NewMeetup /> },
      { path: '/me', element: <Me /> },
      { path: '/about', element: <About /> },
      { path: '/discover/personalise', element: <Personalise /> },
      { path: '/discover/city', element: <CityGuide /> },
      { path: '/glossary', element: <Glossary /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])

export default function App() {
  return <RouterProvider router={router} />
}
