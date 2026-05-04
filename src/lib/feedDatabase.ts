export interface LocalFeedEntry {
  name: string;
  cp: number;
  me: number;
  ndf: number;
  dm: number;
  price: number;
}

export const FEED_DATABASE: Record<string, LocalFeedEntry> = {
  corn: {
    name: "Corn",
    cp: 8.5,
    me: 2.9,
    ndf: 10,
    dm: 89,
    price: 10.5,
  },
  "soybean meal": {
    name: "Soybean Meal",
    cp: 44,
    me: 3.0,
    ndf: 12,
    dm: 90,
    price: 28,
  },
  berseem: {
    name: "Berseem Clover",
    cp: 17,
    me: 2.2,
    ndf: 35,
    dm: 20,
    price: 2.5,
  },
  "rice straw": {
    name: "Rice Straw",
    cp: 3,
    me: 1.5,
    ndf: 70,
    dm: 85,
    price: 1.2,
  },
  wheat_bran: {
    name: "Wheat Bran",
    cp: 15,
    me: 2.5,
    ndf: 40,
    dm: 88,
    price: 6,
  },
};
