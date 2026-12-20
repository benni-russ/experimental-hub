import { lazy } from 'react';
import { Route, Routes } from 'react-router';
import { Layout } from './Layout.js';
import { Today } from './pages/Today.js';

// Die Startseite kommt mit dem ersten Bündel, alle übrigen Seiten laden beim
// ersten Aufruf nach (Ladezustand in Layout). So bleibt keine Datei über 500 kB.
const Path = lazy(() => import('./pages/Path.js').then((m) => ({ default: m.Path })));
const Project = lazy(() => import('./pages/Project.js').then((m) => ({ default: m.Project })));
const Review = lazy(() => import('./pages/Review.js').then((m) => ({ default: m.Review })));
const Notes = lazy(() => import('./pages/Notes.js').then((m) => ({ default: m.Notes })));
const Search = lazy(() => import('./pages/Search.js').then((m) => ({ default: m.Search })));
const Settings = lazy(() => import('./pages/Settings.js').then((m) => ({ default: m.Settings })));
const NotFound = lazy(() => import('./pages/NotFound.js').then((m) => ({ default: m.NotFound })));

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Today />} />
        <Route path="pfad" element={<Path />} />
        <Route path="projekt/:id" element={<Project />} />
        <Route path="lernrunde" element={<Review />} />
        <Route path="notizen" element={<Notes />} />
        <Route path="suche" element={<Search />} />
        <Route path="einstellungen" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
