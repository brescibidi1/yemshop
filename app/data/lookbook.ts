export interface Piece {
  id: string
  category: 'sneakers' | 'heels' | 'shirts' | 'caps' | 'bags'
  price: number
  sizes: string[]
}

export const pieces: Piece[] = [
  { id: 'TRK-01', category: 'sneakers', price: 24500, sizes: ['39', '40', '41', '42', '43', '44'] },
  { id: 'ANG-02', category: 'heels', price: 19500, sizes: ['36', '37', '38', '39', '40'] },
  { id: 'BLK-03', category: 'shirts', price: 8500, sizes: ['S', 'M', 'L', 'XL'] },
  { id: 'VIS-04', category: 'caps', price: 6500, sizes: [] },
  { id: 'UTL-05', category: 'bags', price: 12500, sizes: [] },
]
