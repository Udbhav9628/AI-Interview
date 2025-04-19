import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface PricingCardProps {
  title: string
  price: string
  period?: string
  description: string
  features: string[]
  buttonText: string
  buttonVariant?: "default" | "outline"
  highlighted?: boolean
}

export default function PricingCard({
  title,
  price,
  period,
  description,
  features,
  buttonText,
  buttonVariant = "default",
  highlighted = false,
}: PricingCardProps) {
  return (
    <Card
      className={cn(
        "flex flex-col justify-between transition-all",
        highlighted &&
          "border-primary shadow-md relative before:absolute before:inset-0 before:rounded-lg before:border-2 before:border-primary before:content-[''] before:-z-10 before:translate-x-2 before:translate-y-2",
      )}
    >
      <div>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-3xl font-bold">{price}</span>
            {period && <span className="text-muted-foreground">{period}</span>}
          </div>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {features.map((feature, i) => (
              <li key={i} className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                <span className="text-sm">{feature}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </div>
      <CardFooter className="pt-4">
        <Button variant={buttonVariant} className="w-full">
          {buttonText}
        </Button>
      </CardFooter>
    </Card>
  )
}

