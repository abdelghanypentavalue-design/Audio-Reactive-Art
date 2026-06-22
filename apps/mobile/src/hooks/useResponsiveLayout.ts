import { useWindowDimensions } from 'react-native';

export interface ResponsiveLayout {
  width: number;
  height: number;
  isLandscape: boolean;
  isPortrait: boolean;
  isTablet: boolean;
  isKiosk: boolean;
  columns: number;
  mediaHeight: number;
  contentMaxWidth: number;
}

export function useResponsiveLayout(): ResponsiveLayout {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const isPortrait = !isLandscape;
  const shortSide = Math.min(width, height);
  const isTablet = shortSide >= 768;
  const isKiosk = shortSide >= 1024;

  let columns = 1;
  if (isLandscape && isTablet) columns = 3;
  else if (isLandscape) columns = 2;
  else if (isTablet) columns = 2;

  const mediaHeight = isLandscape
    ? Math.min(height * 0.58, 480)
    : Math.min(width * 0.9, 400);

  const contentMaxWidth = isKiosk ? 1400 : isTablet ? 1100 : 600;

  return {
    width,
    height,
    isLandscape,
    isPortrait,
    isTablet,
    isKiosk,
    columns,
    mediaHeight,
    contentMaxWidth,
  };
}
