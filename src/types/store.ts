export interface StoreProduct {
  id: string;
  title: string;
  rawTitle: string;
  price: string;
  oldPrice: string;
  discount: string;
  numPrice: number | null;
  sku: string;
  stock: string;
  categories: string[];
  thumbnail: string;
  images: string[];
  descriptionLines: string[];
  postUrl: string;
  published: string;
}

export interface CartItem {
  id: string;
  title: string;
  sku: string;
  price: string;
  numPrice: number | null;
  img: string;
  qty: number;
  excluded: boolean;
}

export interface FavoriteItem {
  id: string;
  rawTitle: string;
  title: string;
  sku: string;
  price: string;
  numPrice: number | null;
  img: string;
  excluded: boolean;
}

export interface UserProfile {
  name: string;
  phone: string;
  address: string;
  loginType?: string;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  productTitle: string;
  sku: string;
  price: string;
  size: string;
  area: string;
  charge: number;
  paymentType: 'ADVANCE' | 'COD';
  method?: 'bKash' | 'Nagad' | 'Rocket';
  senderNumber?: string;
  trxId?: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
}

export interface StoreFeedResponse {
  storeTitle: string;
  storeSubtitle: string;
  blogUrl: string;
  updatedAt: string;
  totalCount: number;
  categories: string[];
  products: StoreProduct[];
}
