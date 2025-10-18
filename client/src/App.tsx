import React, { useState } from 'react';
import './App.css';

function App() {
  const [images, setImages] = useState([
    // Mock data, replace with actual data from the server
    { id: 1, src: 'https://via.placeholder.com/150', name: 'Image 1' },
    { id: 2, src: 'https://via.placeholder.com/150', name: 'Image 2' },
    { id: 3, src: 'https://via.placeholder.com/150', name: 'Image 3' },
    { id: 4, src: 'https://via.placeholder.com/150', name: 'Image 4' },
    { id: 5, src: 'https://via.placeholder.com/150', name: 'Image 5' },
    { id: 6, src: 'https://via.placeholder.com/150', name: 'Image 6' },
  ]);

  const handleUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    // Handle image upload logic here
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const newImage = {
          id: images.length + 1,
          src: reader.result as string,
          name: file.name,
        };
        setImages([...images, newImage]);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>图片管理网站</h1>
        <input type="file" id="upload" accept="image/*" style={{ display: 'none' }} onChange={handleUpload} />
        <label htmlFor="upload" className="upload-button">上传图片</label>
      </header>
      <div className="app-body">
        <aside className="sidebar">
          <h2>相册</h2>
          <ul>
            <li>风景</li>
            <li>人物</li>
            <li>动物</li>
          </ul>
        </aside>
        <main className="main-content">
          <div className="image-grid">
            {images.map(image => (
              <div key={image.id} className="image-item">
                <img src={image.src} alt={image.name} />
                <p>{image.name}</p>
              </div>
            ))}
          </div>
        </main>
      </div>
      <footer className="app-footer">
        <p>&copy; 2025 图片管理网站</p>
      </footer>
    </div>
  );
}

export default App;
