import React, { useEffect, useState } from 'react';
import { Text } from 'ink';

export const LoadingIndicator: React.FC = () => {
  const [dots, setDots] = useState(1);

  useEffect(() => {
    const timer = setInterval(() => {
      setDots(prev => (prev % 3) + 1);
    }, 300);
    return () => clearInterval(timer);
  }, []);

  return (
    <Text color="#f97316">
      {' '.repeat(dots)}
    </Text>
  );
};
