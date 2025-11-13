import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@shopify/polaris';

export default function Navbar() {
  return (
    <Card sectioned>
      <nav style={{ display: 'flex', gap: '1rem' }}>
        <Link to="/">🏠 Dashboard</Link>
        <Link to="/products">🛍️ Products</Link>
        <Link to="/orders">📦 Orders</Link>
      </nav>
    </Card>
  );
}