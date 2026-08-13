import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {DataCollectionView} from './components/DataCollectionView.tsx';
import './index.css';

// Truy cập chế độ thu dữ liệu qua URL hash #collect (tách biệt với game).
const isCollectMode = window.location.hash.replace('#', '').toLowerCase() === 'collect';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isCollectMode ? <DataCollectionView /> : <App />}
  </StrictMode>,
);
