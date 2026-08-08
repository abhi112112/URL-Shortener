'use client';

import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

export default function DeviceChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        No device data recorded yet.
      </div>
    );
  }

  const chartData = {
    labels: data.map((item) => item.device),
    datasets: [
      {
        data: data.map((item) => item.count),
        backgroundColor: [
          'rgba(99, 102, 241, 0.8)',   // Desktop - Indigo
          'rgba(56, 189, 248, 0.8)',   // Mobile - Sky
          'rgba(192, 132, 252, 0.8)',  // Tablet - Purple
          'rgba(244, 63, 94, 0.8)',    // Bot - Rose
        ],
        borderColor: '#1e293b',
        borderWidth: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#cbd5e1',
          padding: 16,
          usePointStyle: true,
          font: {
            size: 12,
          },
        },
      },
      tooltip: {
        backgroundColor: '#1e293b',
        titleColor: '#f8fafc',
        bodyColor: '#cbd5e1',
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
        padding: 12,
      },
    },
    cutout: '70%',
  };

  return (
    <div className="h-72 w-full flex items-center justify-center">
      <Doughnut data={chartData} options={options} />
    </div>
  );
}
