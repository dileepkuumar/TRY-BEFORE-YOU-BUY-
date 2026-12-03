import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Store from '../models/Store.js';
import Product from '../models/Product.js';
import Inventory from '../models/Inventory.js';
import Reservation from '../models/Reservation.js';
import Wishlist from '../models/Wishlist.js';
import SearchHistory from '../models/SearchHistory.js';

/* ---------------- reference data ---------------- */

const BRANDS = ['H&M', 'Trends', 'Westside', 'Lifestyle', 'Pantaloons', 'Max', 'Armani Exchange', 'Zudio', "Levi's", 'Adidas'];

// area -> approximate { lat, lng } in Bengaluru
const AREAS = [
  { area: 'Koramangala', lat: 12.9352, lng: 77.6245 },
  { area: 'Indiranagar', lat: 12.9719, lng: 77.6412 },
  { area: 'Whitefield', lat: 12.9698, lng: 77.75 },
  { area: 'HSR Layout', lat: 12.9116, lng: 77.6473 },
  { area: 'Electronic City', lat: 12.8452, lng: 77.6602 },
  { area: 'Jayanagar', lat: 12.925, lng: 77.5938 },
  { area: 'Rajajinagar', lat: 12.9982, lng: 77.555 },
  { area: 'Malleshwaram', lat: 13.0035, lng: 77.5647 },
  { area: 'Yelahanka', lat: 13.1007, lng: 77.5963 },
  { area: 'Marathahalli', lat: 12.9591, lng: 77.6974 },
];

const CATEGORIES = [
  { name: 'Shirts', gender: 'men', sizes: ['S', 'M', 'L', 'XL', 'XXL'] },
  { name: 'T-Shirts', gender: 'unisex', sizes: ['S', 'M', 'L', 'XL', 'XXL'] },
  { name: 'Jeans', gender: 'unisex', sizes: ['28', '30', '32', '34', '36', '38'] },
  { name: 'Trousers', gender: 'men', sizes: ['28', '30', '32', '34', '36'] },
  { name: 'Dresses', gender: 'women', sizes: ['XS', 'S', 'M', 'L', 'XL'] },
  { name: 'Kurtas', gender: 'women', sizes: ['S', 'M', 'L', 'XL'] },
  { name: 'Jackets', gender: 'unisex', sizes: ['S', 'M', 'L', 'XL'] },
  { name: 'Sneakers', gender: 'unisex', sizes: ['6', '7', '8', '9', '10', '11'] },
  { name: 'Formal Shoes', gender: 'men', sizes: ['6', '7', '8', '9', '10'] },
  { name: 'Hoodies', gender: 'unisex', sizes: ['S', 'M', 'L', 'XL', 'XXL'] },
];

const COLORS = ['Black', 'White', 'Blue', 'Navy', 'Grey', 'Olive', 'Maroon', 'Beige', 'Red', 'Green', 'Pink', 'Brown'];

const FITS = ['Slim Fit', 'Regular Fit', 'Oversized', 'Relaxed', 'Skinny', 'Classic'];
const ADJ = ['Premium', 'Essential', 'Everyday', 'Signature', 'Urban', 'Casual', 'Heritage', 'Performance'];

const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const sample = (arr, n) => {
  const c = [...arr];
  const out = [];
  while (out.length < n && c.length) out.push(c.splice(Math.floor(Math.random() * c.length), 1)[0]);
  return out;
};
const priceFor = (cat) => {
  const base = { Sneakers: 2500, 'Formal Shoes': 2200, Jackets: 2800, Dresses: 1500, Jeans: 1800 }[cat] || 900;
  return base + Math.floor(Math.random() * 12) * 100;
};
// Real, license-free stock photos (Pexels/Unsplash/Freepik) curated per
// category AND per colour, so every product shows an actual photo of that
// garment/footwear type, in the colour actually being viewed, instead of a
// randomly-matched third-party image. `imagesFor` picks the pool for the
// requested colour (falling back to the category's Black set if a colour
// pool is somehow missing) and cycles through it deterministically so
// repeated seed runs are stable.
const CATEGORY_COLOR_IMAGES = {
  'Dresses': {
    Beige: ['https://images.pexels.com/photos/7956307/pexels-photo-7956307.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1', 'https://images.pexels.com/photos/7588510/pexels-photo-7588510.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'],
    Black: ['https://images.pexels.com/photos/1636373/pexels-photo-1636373.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/10055307/pexels-photo-10055307.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Blue: ['https://images.pexels.com/photos/5485499/pexels-photo-5485499.png?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/9281585/pexels-photo-9281585.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Brown: ['https://images.pexels.com/photos/29945212/pexels-photo-29945212/free-photo-of-elegant-woman-posing-in-stylish-dress.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Green: ['https://images.pexels.com/photos/14843969/pexels-photo-14843969.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/11791960/pexels-photo-11791960.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Grey: ['https://images.pexels.com/photos/3350571/pexels-photo-3350571.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/9618140/pexels-photo-9618140.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Maroon: ['https://images.pexels.com/photos/9393313/pexels-photo-9393313.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/9393432/pexels-photo-9393432.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Navy: ['https://images.pexels.com/photos/5605689/pexels-photo-5605689.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/6036463/pexels-photo-6036463.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Olive: ['https://images.pexels.com/photos/7623418/pexels-photo-7623418.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/1149277/pexels-photo-1149277.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Pink: ['https://images.pexels.com/photos/9800063/pexels-photo-9800063.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/10990409/pexels-photo-10990409.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'],
    Red: ['https://images.pexels.com/photos/2902091/pexels-photo-2902091.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/11844297/pexels-photo-11844297.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    White: ['https://images.pexels.com/photos/8749437/pexels-photo-8749437.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/8749432/pexels-photo-8749432.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
  },
  'Formal Shoes': {
    Beige: ['https://images.pexels.com/photos/12210270/pexels-photo-12210270.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/3558802/pexels-photo-3558802.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Black: ['https://images.pexels.com/photos/15557047/pexels-photo-15557047/free-photo-of-black-elegant-formal-man-shoes.jpeg?cs=tinysrgb&dpr=1&w=500'],
    Blue: ['https://images.pexels.com/photos/12210270/pexels-photo-12210270.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/8625661/pexels-photo-8625661.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Brown: ['https://images.pexels.com/photos/15557047/pexels-photo-15557047/free-photo-of-black-elegant-formal-man-shoes.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.unsplash.com/photo-1673201183138-e68d0b47dbe5?fm=jpg&q=60&w=3000&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA=='],
    Green: ['https://images.pexels.com/photos/15557047/pexels-photo-15557047/free-photo-of-black-elegant-formal-man-shoes.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Grey: ['https://images.pexels.com/photos/15557047/pexels-photo-15557047/free-photo-of-black-elegant-formal-man-shoes.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Maroon: ['https://images.pexels.com/photos/27204303/pexels-photo-27204303/free-photo-of-the-brown-loafer-with-a-snake-skin-print-is-on-a-tan-background.jpeg?cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/36589772/pexels-photo-36589772/free-photo-of-elegant-brown-leather-high-heel-shoes-on-display.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Navy: ['https://images.pexels.com/photos/3558802/pexels-photo-3558802.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/8625661/pexels-photo-8625661.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Olive: ['https://images.pexels.com/photos/15557047/pexels-photo-15557047/free-photo-of-black-elegant-formal-man-shoes.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Pink: ['https://images.pexels.com/photos/8933191/pexels-photo-8933191.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/3558802/pexels-photo-3558802.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Red: ['https://images.pexels.com/photos/15557047/pexels-photo-15557047/free-photo-of-black-elegant-formal-man-shoes.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    White: ['https://images.pexels.com/photos/15557047/pexels-photo-15557047/free-photo-of-black-elegant-formal-man-shoes.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
  },
  'Hoodies': {
    Beige: ['https://images.pexels.com/photos/6311056/pexels-photo-6311056.jpeg?cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/7479818/pexels-photo-7479818.jpeg?cs=tinysrgb&dpr=1&w=500'],
    Black: ['https://images.pexels.com/photos/4100485/pexels-photo-4100485.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/7699539/pexels-photo-7699539.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Blue: ['https://images.pexels.com/photos/6311123/pexels-photo-6311123.jpeg?cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/7207756/pexels-photo-7207756.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'],
    Brown: ['https://images.pexels.com/photos/7479825/pexels-photo-7479825.jpeg?cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/8523070/pexels-photo-8523070.jpeg?cs=tinysrgb&dpr=1&w=500'],
    Green: ['https://images.pexels.com/photos/9775544/pexels-photo-9775544.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/12121668/pexels-photo-12121668.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'],
    Grey: ['https://images.pexels.com/photos/6995859/pexels-photo-6995859.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/6995856/pexels-photo-6995856.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Maroon: ['https://images.pexels.com/photos/14930822/pexels-photo-14930822.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/13599828/pexels-photo-13599828.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Navy: ['https://images.pexels.com/photos/5840463/pexels-photo-5840463.jpeg?cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/11008012/pexels-photo-11008012.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Olive: ['https://images.pexels.com/photos/9604304/pexels-photo-9604304.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/5840463/pexels-photo-5840463.jpeg?cs=tinysrgb&dpr=1&w=500'],
    Pink: ['https://images.pexels.com/photos/6543892/pexels-photo-6543892.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/6543909/pexels-photo-6543909.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Red: ['https://images.pexels.com/photos/14072375/pexels-photo-14072375.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/7763201/pexels-photo-7763201.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    White: ['https://images.pexels.com/photos/6311056/pexels-photo-6311056.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/5474310/pexels-photo-5474310.jpeg?cs=tinysrgb&dpr=1&w=500'],
  },
  'Jackets': {
    Beige: ['https://images.pexels.com/photos/7870305/pexels-photo-7870305.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/7870010/pexels-photo-7870010.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Black: ['https://images.pexels.com/photos/9452719/pexels-photo-9452719.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/4750171/pexels-photo-4750171.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Blue: ['https://images.pexels.com/photos/5037816/pexels-photo-5037816.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/7038112/pexels-photo-7038112.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Brown: ['https://images.pexels.com/photos/11306713/pexels-photo-11306713.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/7870303/pexels-photo-7870303.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Green: ['https://images.pexels.com/photos/11798798/pexels-photo-11798798.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/5911937/pexels-photo-5911937.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Grey: ['https://images.pexels.com/photos/10559973/pexels-photo-10559973.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/9242081/pexels-photo-9242081.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Maroon: ['https://images.pexels.com/photos/4090637/pexels-photo-4090637.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/11306713/pexels-photo-11306713.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Navy: ['https://images.pexels.com/photos/1171714/pexels-photo-1171714.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/6036518/pexels-photo-6036518.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Olive: ['https://images.pexels.com/photos/7623418/pexels-photo-7623418.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/7596567/pexels-photo-7596567.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Pink: ['https://images.pexels.com/photos/12712820/pexels-photo-12712820.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/12712828/pexels-photo-12712828.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Red: ['https://images.pexels.com/photos/13085464/pexels-photo-13085464.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1', 'https://images.pexels.com/photos/7199661/pexels-photo-7199661.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    White: ['https://images.pexels.com/photos/14909886/pexels-photo-14909886.jpeg?cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/14726762/pexels-photo-14726762.jpeg?cs=tinysrgb&dpr=1&w=500'],
  },
  'Jeans': {
    Beige: ['https://images.pexels.com/photos/12750156/pexels-photo-12750156.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Black: ['https://images.pexels.com/photos/13187713/pexels-photo-13187713.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/6371786/pexels-photo-6371786.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Blue: ['https://images.pexels.com/photos/7327181/pexels-photo-7327181.jpeg?cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/10133274/pexels-photo-10133274.jpeg?cs=tinysrgb&dpr=1&w=500'],
    Brown: ['https://images.pexels.com/photos/4700555/pexels-photo-4700555.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1', 'https://images.pexels.com/photos/4077313/pexels-photo-4077313.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Green: ['https://images.pexels.com/photos/4918151/pexels-photo-4918151.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/1845853/pexels-photo-1845853.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Grey: ['https://images.pexels.com/photos/7327181/pexels-photo-7327181.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/7764611/pexels-photo-7764611.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Maroon: ['https://images.pexels.com/photos/16601585/pexels-photo-16601585/free-photo-of-beautiful-woman-in-pants-and-blouse-sitting-on-floor.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/4689900/pexels-photo-4689900.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Navy: ['https://images.pexels.com/photos/6765187/pexels-photo-6765187.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/1966688/pexels-photo-1966688.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Olive: ['https://images.pexels.com/photos/4066290/pexels-photo-4066290.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/3081404/pexels-photo-3081404.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Pink: ['https://images.pexels.com/photos/9558246/pexels-photo-9558246.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1', 'https://images.pexels.com/photos/9180481/pexels-photo-9180481.jpeg?cs=tinysrgb&dpr=1&w=500'],
    Red: ['https://images.pexels.com/photos/11930314/pexels-photo-11930314.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/9036893/pexels-photo-9036893.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'],
    White: ['https://images.pexels.com/photos/6769350/pexels-photo-6769350.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/6746959/pexels-photo-6746959.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
  },
  'Kurtas': {
    Beige: ['https://images.pexels.com/photos/28758558/pexels-photo-28758558/free-photo-of-traditional-indian-outfit-in-green-park-setting.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/6700351/pexels-photo-6700351.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Black: ['https://images.pexels.com/photos/33785213/pexels-photo-33785213/free-photo-of-man-in-black-kurta-walking-outdoors.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Blue: ['https://images.pexels.com/photos/37617189/pexels-photo-37617189/free-photo-of-man-in-traditional-indian-attire-walking-outdoors.jpeg?cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/8818641/pexels-photo-8818641.jpeg?cs=tinysrgb&dpr=1&w=500'],
    Brown: ['https://images.pexels.com/photos/8621669/pexels-photo-8621669.jpeg?w=1260&h=750&dpr=1', 'https://images.pexels.com/photos/8770949/pexels-photo-8770949.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Green: ['https://images.pexels.com/photos/10322690/pexels-photo-10322690.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/8621978/pexels-photo-8621978.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Grey: ['https://images.pexels.com/photos/13121638/pexels-photo-13121638.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/8217656/pexels-photo-8217656.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Maroon: ['https://images.pexels.com/photos/31371016/pexels-photo-31371016/free-photo-of-stylish-man-in-traditional-kurta-outdoors.png?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/4689900/pexels-photo-4689900.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Navy: ['https://images.pexels.com/photos/9474563/pexels-photo-9474563.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/8217656/pexels-photo-8217656.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Olive: ['https://images.pexels.com/photos/10322690/pexels-photo-10322690.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/8217656/pexels-photo-8217656.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Pink: ['https://images.pexels.com/photos/7270137/pexels-photo-7270137.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/10322690/pexels-photo-10322690.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Red: ['https://images.pexels.com/photos/10322690/pexels-photo-10322690.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/35521738/pexels-photo-35521738/free-photo-of-elegant-portrait-of-a-woman-in-traditional-indian-attire.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    White: ['https://images.pexels.com/photos/17585737/pexels-photo-17585737/free-photo-of-man-posing-in-an-apron.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/33785213/pexels-photo-33785213/free-photo-of-man-in-black-kurta-walking-outdoors.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
  },
  'Shirts': {
    Beige: ['https://images.pexels.com/photos/7752618/pexels-photo-7752618.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/9558698/pexels-photo-9558698.jpeg?cs=tinysrgb&dpr=1&w=500'],
    Black: ['https://images.pexels.com/photos/5611477/pexels-photo-5611477.jpeg?cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/4066292/pexels-photo-4066292.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Blue: ['https://images.pexels.com/photos/11633834/pexels-photo-11633834.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/4584093/pexels-photo-4584093.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Brown: ['https://images.pexels.com/photos/12395679/pexels-photo-12395679.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/12395682/pexels-photo-12395682.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'],
    Green: ['https://images.pexels.com/photos/8727553/pexels-photo-8727553.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/1983925/pexels-photo-1983925.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Grey: ['https://images.pexels.com/photos/9379454/pexels-photo-9379454.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/7322322/pexels-photo-7322322.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Maroon: ['https://images.pexels.com/photos/10398635/pexels-photo-10398635.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/11351725/pexels-photo-11351725.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Navy: ['https://images.pexels.com/photos/1605933/pexels-photo-1605933.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/11784606/pexels-photo-11784606.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Olive: ['https://images.pexels.com/photos/1149277/pexels-photo-1149277.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/5681602/pexels-photo-5681602.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Pink: ['https://images.pexels.com/photos/4835019/pexels-photo-4835019.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1', 'https://images.pexels.com/photos/8801186/pexels-photo-8801186.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Red: ['https://images.pexels.com/photos/3363712/pexels-photo-3363712.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1', 'https://images.pexels.com/photos/13026307/pexels-photo-13026307.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    White: ['https://images.pexels.com/photos/6787007/pexels-photo-6787007.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/8217304/pexels-photo-8217304.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
  },
  'Sneakers': {
    Beige: ['https://images.pexels.com/photos/15694860/pexels-photo-15694860/free-photo-of-person-wearing-pair-of-beige-leather-shoes.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/2043476/pexels-photo-2043476.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Black: ['https://images.pexels.com/photos/9521206/pexels-photo-9521206.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/1383448/pexels-photo-1383448.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'],
    Blue: ['https://images.pexels.com/photos/16918373/pexels-photo-16918373/free-photo-of-pair-of-blue-white-nike-air-jordan-sneakers-on-a-black-background.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1', 'https://images.pexels.com/photos/16947115/pexels-photo-16947115/free-photo-of-close-up-of-shoes.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Brown: ['https://images.pexels.com/photos/2157078/pexels-photo-2157078.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/6961151/pexels-photo-6961151.jpeg?cs=tinysrgb&dpr=1&w=500'],
    Green: ['https://images.pexels.com/photos/13125244/pexels-photo-13125244.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/8009117/pexels-photo-8009117.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'],
    Grey: ['https://images.pexels.com/photos/3261069/pexels-photo-3261069.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/1598505/pexels-photo-1598505.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Maroon: ['https://images.pexels.com/photos/10469755/pexels-photo-10469755.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/2157078/pexels-photo-2157078.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Navy: ['https://images.pexels.com/photos/3261068/pexels-photo-3261068.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/1858407/pexels-photo-1858407.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Olive: ['https://images.unsplash.com/photo-1608229751021-ed4bd8677753?fm=jpg&q=60&w=3000&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Nnx8d2hpdGUlMjBzaG9lc3xlbnwwfHwwfHx8MA==', 'https://images.pexels.com/photos/21419626/pexels-photo-21419626/free-photo-of-pair-of-white-sports-shoes.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Pink: ['https://img.freepik.com/premium-photo/pair-trendy-white-sneakers-light-pink-background-flat-lay-space-text_486502-991.jpg', 'https://img.freepik.com/premium-photo/white-sneakers-pink-background_87742-27423.jpg'],
    Red: ['https://images.pexels.com/photos/12792612/pexels-photo-12792612.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/2016144/pexels-photo-2016144.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    White: ['https://images.pexels.com/photos/6258910/pexels-photo-6258910.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/1040427/pexels-photo-1040427.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
  },
  'T-Shirts': {
    Beige: ['https://images.pexels.com/photos/7752618/pexels-photo-7752618.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/6786611/pexels-photo-6786611.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Black: ['https://images.pexels.com/photos/9558596/pexels-photo-9558596.jpeg?cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/9558902/pexels-photo-9558902.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Blue: ['https://images.pexels.com/photos/2559675/pexels-photo-2559675.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/8543375/pexels-photo-8543375.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Brown: ['https://images.pexels.com/photos/10204116/pexels-photo-10204116.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/12395682/pexels-photo-12395682.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'],
    Green: ['https://images.pexels.com/photos/8727553/pexels-photo-8727553.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/8727457/pexels-photo-8727457.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Grey: ['https://images.pexels.com/photos/9379454/pexels-photo-9379454.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/7322322/pexels-photo-7322322.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Maroon: ['https://images.pexels.com/photos/10398635/pexels-photo-10398635.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/11351725/pexels-photo-11351725.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Navy: ['https://images.pexels.com/photos/16048170/pexels-photo-16048170/free-photo-of-young-woman-in-casual-clothes-posing-in-studio.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/7475041/pexels-photo-7475041.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Olive: ['https://images.pexels.com/photos/7596567/pexels-photo-7596567.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/1580009/pexels-photo-1580009.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Pink: ['https://images.pexels.com/photos/6787008/pexels-photo-6787008.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/6787007/pexels-photo-6787007.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Red: ['https://images.pexels.com/photos/9426709/pexels-photo-9426709.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/7904141/pexels-photo-7904141.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    White: ['https://images.pexels.com/photos/8217304/pexels-photo-8217304.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1', 'https://images.pexels.com/photos/8217431/pexels-photo-8217431.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
  },
  'Trousers': {
    Beige: ['https://images.pexels.com/photos/10341113/pexels-photo-10341113.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/6700347/pexels-photo-6700347.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Black: ['https://images.pexels.com/photos/2897533/pexels-photo-2897533.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/7205905/pexels-photo-7205905.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Blue: ['https://images.pexels.com/photos/7202779/pexels-photo-7202779.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/2897533/pexels-photo-2897533.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Brown: ['https://images.pexels.com/photos/11033991/pexels-photo-11033991.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/11301197/pexels-photo-11301197.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Green: ['https://images.pexels.com/photos/17938977/pexels-photo-17938977/free-photo-of-young-man-posing-in-olive-sweatshirt-and-light-brown-pants.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Grey: ['https://images.pexels.com/photos/7322322/pexels-photo-7322322.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Maroon: ['https://images.pexels.com/photos/4689900/pexels-photo-4689900.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/7881299/pexels-photo-7881299.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Navy: ['https://images.pexels.com/photos/6036518/pexels-photo-6036518.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/4246792/pexels-photo-4246792.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Olive: ['https://images.pexels.com/photos/10415854/pexels-photo-10415854.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/9464625/pexels-photo-9464625.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    Pink: ['https://images.pexels.com/photos/885587/pexels-photo-885587.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/7203482/pexels-photo-7203482.jpeg?cs=tinysrgb&dpr=1&w=500'],
    Red: ['https://images.pexels.com/photos/5705498/pexels-photo-5705498.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/3951783/pexels-photo-3951783.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500'],
    White: ['https://images.pexels.com/photos/10415854/pexels-photo-10415854.jpeg?auto=compress&cs=tinysrgb&dpr=1&w=500', 'https://images.pexels.com/photos/12928882/pexels-photo-12928882.jpeg?cs=tinysrgb&dpr=1&w=500'],
  },
};
let imgSeq = 0;
// Returns a small pool of real photos for a given category + colour. Cycles
// through the pool so consecutive calls for the same colour still vary.
const imagesFor = (category, color, count = 2) => {
  const catPools = CATEGORY_COLOR_IMAGES[category] || CATEGORY_COLOR_IMAGES.Shirts;
  const pool = catPools[color] || catPools.Black || Object.values(catPools)[0];
  const out = [];
  for (let i = 0; i < count; i++) out.push(pool[(imgSeq++) % pool.length]);
  return out;
};

/* ---------------- seeding ---------------- */

const destroy = async () => {
  await Promise.all([
    User.deleteMany(),
    Store.deleteMany(),
    Product.deleteMany(),
    Inventory.deleteMany(),
    Reservation.deleteMany(),
    Wishlist.deleteMany(),
    SearchHistory.deleteMany(),
  ]);
  console.log('✓ Cleared all collections');
};

const seed = async () => {
  await destroy();

  /* Users: 1 admin, 20 store owners, 2 customers */
  const admin = await User.create({
    name: 'Platform Admin',
    email: 'admin@tbyb.com',
    password: 'admin123',
    role: 'admin',
  });

  const owners = [];
  for (let i = 0; i < 20; i++) {
    owners.push({
      name: `Store Owner ${i + 1}`,
      email: `owner${i + 1}@tbyb.com`,
      password: 'owner123',
      role: 'store_owner',
      phone: `90000000${String(i + 1).padStart(2, '0')}`,
    });
  }
  const ownerDocs = await User.create(owners);

  const customer = await User.create({
    name: 'Demo Customer',
    email: 'customer@tbyb.com',
    password: 'customer123',
    role: 'customer',
    phone: '9876543210',
  });

  console.log('✓ Created users (admin + 20 owners + 1 customer)');

  /* Stores: 20 across 10 areas (2 per area), each tied to a brand + owner */
  const storeDocs = [];
  for (let i = 0; i < 20; i++) {
    const loc = AREAS[i % AREAS.length];
    const brand = BRANDS[i % BRANDS.length];
    // small jitter so co-located stores aren't identical points
    const jitter = () => (Math.random() - 0.5) * 0.01;
    storeDocs.push({
      storeName: `${brand} - ${loc.area}`,
      ownerId: ownerDocs[i]._id,
      brand,
      address: `${100 + i} ${loc.area} Main Road, Bengaluru, Karnataka`,
      area: loc.area,
      city: 'Bengaluru',
      latitude: +(loc.lat + jitter()).toFixed(6),
      longitude: +(loc.lng + jitter()).toFixed(6),
      phone: `0801234${String(1000 + i)}`,
      rating: +(3.8 + Math.random() * 1.2).toFixed(1),
    });
  }
  const stores = await Store.create(storeDocs);
  console.log(`✓ Created ${stores.length} stores`);

  /* Products: 1000 generated */
  const TARGET = 1000;
  const products = [];
  for (let i = 0; i < TARGET; i++) {
    const cat = rand(CATEGORIES);
    const brand = rand(BRANDS);
    const fit = rand(FITS);
    const adj = rand(ADJ);
    const colors = sample(COLORS, 1 + Math.floor(Math.random() * 4));
    const name = `${brand} ${adj} ${fit} ${cat.name.replace(/s$/, '')}`;
    // One real photo set per available colour, so switching the colour
    // swatch on the product page shows a photo that matches that colour.
    const colorImages = {};
    for (const c of colors) colorImages[c] = imagesFor(cat.name, c);
    const images = colorImages[colors[0]];
    products.push({
      name,
      brand,
      category: cat.name,
      gender: cat.gender,
      description: `${adj} ${fit.toLowerCase()} ${cat.name.toLowerCase()} from ${brand}. Available in ${colors.join(', ')}. Try it on in-store before you buy to check fit, fabric and colour.`,
      price: priceFor(cat.name),
      images,
      colorImages,
      colors,
      sizes: cat.sizes,
    });
  }
  const productDocs = await Product.insertMany(products);
  console.log(`✓ Created ${productDocs.length} products`);

  /* Inventory: each store stocks a random slice of products (~80 each) */
  const invRows = [];
  for (const store of stores) {
    // prefer products of the store's own brand, plus a random mix
    const brandProducts = productDocs.filter((p) => p.brand === store.brand);
    const others = sample(productDocs, 60);
    const stocked = sample([...brandProducts, ...others], 80);
    const seen = new Set();
    for (const p of stocked) {
      const sizes = sample(p.sizes, 1 + Math.floor(Math.random() * Math.min(4, p.sizes.length)));
      const colors = sample(p.colors, 1 + Math.floor(Math.random() * Math.min(2, p.colors.length)));
      for (const size of sizes) {
        for (const color of colors) {
          const key = `${store._id}-${p._id}-${size}-${color}`;
          if (seen.has(key)) continue;
          seen.add(key);
          invRows.push({
            storeId: store._id,
            productId: p._id,
            size,
            color,
            stock: 1 + Math.floor(Math.random() * 15),
          });
        }
      }
    }
  }
  await Inventory.insertMany(invRows, { ordered: false }).catch(() => {});
  console.log(`✓ Created ~${invRows.length} inventory rows`);

  /* A few demo reservations + wishlist + search history for the demo customer */
  const someProducts = sample(productDocs, 4);
  await Wishlist.insertMany(
    someProducts.slice(0, 3).map((p) => ({ userId: customer._id, productId: p._id }))
  ).catch(() => {});
  await SearchHistory.insertMany([
    { userId: customer._id, query: 'black shirt', category: 'Shirts' },
    { userId: customer._id, query: 'white sneakers', category: 'Sneakers' },
    { userId: customer._id, query: 'oversized t-shirt', category: 'T-Shirts' },
  ]).catch(() => {});

  const invForRes = await Inventory.findOne({ stock: { $gt: 0 } }).populate('productId');
  if (invForRes) {
    await Reservation.create({
      userId: customer._id,
      storeId: invForRes.storeId,
      productId: invForRes.productId._id,
      size: invForRes.size,
      color: invForRes.color,
      date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      time: '17:30',
      status: 'pending',
    });
  }
  console.log('✓ Created demo wishlist, search history and a reservation');

  console.log('\n──────────── DEMO LOGINS ────────────');
  console.log('Admin     -> admin@tbyb.com / admin123');
  console.log('Store Own -> owner1@tbyb.com / owner123  (… owner20)');
  console.log('Customer  -> customer@tbyb.com / customer123');
  console.log('─────────────────────────────────────\n');
};

const run = async () => {
  await connectDB();
  try {
    if (process.argv.includes('--destroy')) {
      await destroy();
    } else {
      await seed();
    }
    console.log('✓ Seeding complete');
  } catch (err) {
    console.error('✗ Seed error:', err);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

run();
