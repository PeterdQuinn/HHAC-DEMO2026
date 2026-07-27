import AutomationsBoard from '@/components/automations/AutomationsBoard'
import { getAutomations } from '@/lib/queries/automations'
import { getCompany } from '@/lib/tenant'
import { getCurrentWeather } from '@/lib/integrations/weather'

export default async function AutomationsPage() {
  const company = await getCompany()
  const [automations, weather] = await Promise.all([
    getAutomations(),
    // Same reading the header shows, so the heat-advisory card can say where
    // today actually sits against the owner's trigger.
    getCurrentWeather(company.city, company.state),
  ])

  return (
    <AutomationsBoard
      automations={automations}
      weather={{ temperatureF: weather.temperatureF, city: weather.city }}
    />
  )
}
