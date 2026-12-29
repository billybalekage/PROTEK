import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

const getInitials = (name) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("")

export function UserAvatar({ user, className }) {
  return (
    <Avatar className={className}>
      {user?.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
      <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
        {getInitials(user?.fullName || user?.email || "Utilisateur")}
      </AvatarFallback>
    </Avatar>
  )
}