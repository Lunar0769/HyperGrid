const COLORS = ['#2196f3', '#f44336', '#4caf50', '#ff9800', '#9c27b0', '#00bcd4', '#e91e63', '#8bc34a', '#ff5722', '#3f51b5', '#009688', '#cddc39']
export const seatColor = (index) => COLORS[index % COLORS.length]

export default function Avatar({ name, index, dim, small }) {
  return <div className={`mafia-player-avatar ${small ? 'sm' : ''}`} style={{ background: dim ? '#333' : seatColor(index) }} aria-hidden="true">{name[0].toUpperCase()}</div>
}
