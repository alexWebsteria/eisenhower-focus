import { useCallback, useEffect, useState } from 'react'
import {
  getNotifications,
  getProfile,
  getTeamProfiles,
  markNotificationsRead,
} from '../lib/team'
import type { Notification, Profile } from '../types'

export function useTeam(userId?: string) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [team, setTeam] = useState<Profile[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    if (!userId) {
      setProfile(null)
      setTeam([])
      setNotifications([])
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const [nextProfile, nextTeam, nextNotifications] = await Promise.all([
        getProfile(),
        getTeamProfiles(),
        getNotifications(),
      ])
      setProfile(nextProfile)
      setTeam(nextTeam)
      setNotifications(nextNotifications)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    void refresh()
  }, [refresh])

  async function markAllRead() {
    const unread = notifications.filter((item) => !item.read_at).map((item) => item.id)
    await markNotificationsRead(unread)
    setNotifications((current) =>
      current.map((item) =>
        unread.includes(item.id) ? { ...item, read_at: new Date().toISOString() } : item,
      ),
    )
  }

  return { profile, team, notifications, loading, refresh, markAllRead }
}
