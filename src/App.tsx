import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { WithFooter } from './components/Layout';
import Free from './pages/Free';
import Home from './pages/Home';
import Info from './pages/Info';
import Learn from './pages/Learn';
import Lesson from './pages/Lesson';
import MyCube from './pages/MyCube';
import Solve from './pages/Solve';
import Timer from './pages/Timer';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<WithFooter />}>
          <Route path="/" element={<Home />} />
          <Route path="/aprender" element={<Learn />} />
          <Route path="/cronometro/:id?" element={<Timer />} />
          <Route path="/cubo/:id" element={<Info />} />
        </Route>
        <Route path="/aprender/:id/:stage?" element={<Lesson />} />
        <Route path="/resolver/:id" element={<Solve />} />
        <Route path="/livre/:id?" element={<Free />} />
        <Route path="/meu-cubo/:id?" element={<MyCube />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
