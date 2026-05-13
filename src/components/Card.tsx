interface CardProps {
  title: string
  description: string
}

function Card({ title, description }: CardProps) {
  return (
    <article className="card">
      <h2>{title}</h2>
      <p>{description}</p>
    </article>
  )
}

export default Card