import { Routes, Route } from 'react-router-dom';
import AppShell from './layout/AppShell';
import Home from './pages/Home';
import Curriculo from './pages/Curriculo';
import Projects from './pages/Projects';
import Publications from './pages/Publications';
import Certificates from './pages/Certificates';
import NotFound from './pages/NotFound';

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Home />} />
        <Route path="/curriculo" element={<Curriculo />} />
        <Route path="/projetos" element={<Projects />} />
        <Route path="/publicacoes" element={<Publications />} />
        <Route path="/certificados" element={<Certificates />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
