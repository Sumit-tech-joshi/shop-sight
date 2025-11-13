import React, { useEffect, useState } from 'react';
import { Page, Card, Spinner, TextStyle, Button } from '@shopify/polaris';
import axios from 'axios';

interface DashboardData {
  shop: string;
  installedAt?: string;
  message?: string;
}

export default function Dashboard() {
  const shop = new URLSearchParams(window.location.search).get('shop') || '';
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await axios.get(
          `${import.meta.env.VITE_API_HOST}/api/dashboard?shop=${shop}`,
          { withCredentials: true }
        );
        setData(res.data);
      } catch (err: any) {
        setError(err.response?.data?.error || err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [shop]);

  return (
    <Page title="ShopSight Dashboard">
      {loading ? (
        <Spinner accessibilityLabel="Loading dashboard" size="large" />
      ) : error ? (
        <Card sectioned>{error}</Card>
      ) : (
        <Card sectioned>
          <p>
            Connected shop: <TextStyle variation="strong">{data?.shop}</TextStyle>
          </p>
          <p>Installed at: {data?.installedAt || 'N/A'}</p>
          <p>{data?.message}</p>
          <Button onClick={() => window.location.reload()}>Reload</Button>
        </Card>
      )}
    </Page>
  );
}