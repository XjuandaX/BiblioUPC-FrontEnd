import {
  AlertTriangle, ArrowLeft, ArrowRight, Ban, Bell, BookOpen, Bookmark, Building, CalendarDays, Calendar, Camera, Check,
  CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ChartColumn, ClipboardList, Clock, DoorOpen, Database,
  Download, ExternalLink, Eye, EyeOff, FileText, Filter, GraduationCap, Headset, Home, Info, LayoutDashboard,
  LayoutGrid, Library, Lock, LogOut, Mail, MapPin, Menu, Pencil, Phone, Plus, Quote, RefreshCw, Search, Send,
  ShieldCheck, Tablet, Trash2, Upload, User, Users, X, XCircle, UserCog, Sparkles, Settings, ChartPie, TrendingUp, IdCard, Award, ImageUp, QrCode, Star, Link2, Video, Globe, Smartphone, UserPlus, Hash, Image, ListOrdered, KeyRound,
  type LucideIcon,
} from 'lucide-react'

const icons: Record<string, LucideIcon> = {
  'alert-triangle': AlertTriangle, 'arrow-left': ArrowLeft, 'arrow-right': ArrowRight, ban: Ban, bell: Bell,
  'book-open': BookOpen, bookmark: Bookmark, building: Building, 'calendar-days': CalendarDays, calendar: Calendar,
  camera: Camera, check: Check, 'check-circle': CheckCircle2, 'chevron-down': ChevronDown, 'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight, 'chevron-up': ChevronUp, 'bar-chart': ChartColumn, 'clipboard-list': ClipboardList, clock: Clock,
  'door-open': DoorOpen, database: Database, download: Download, 'external-link': ExternalLink, eye: Eye,
  'eye-off': EyeOff, 'file-text': FileText, filter: Filter, 'graduation-cap': GraduationCap, headset: Headset,
  home: Home, info: Info, 'layout-dashboard': LayoutDashboard, 'layout-grid': LayoutGrid, library: Library,
  lock: Lock, 'log-out': LogOut, mail: Mail, 'map-pin': MapPin, menu: Menu, pencil: Pencil, phone: Phone,
  plus: Plus, quote: Quote, refresh: RefreshCw, search: Search, send: Send, 'shield-check': ShieldCheck,
  tablet: Tablet, trash: Trash2, upload: Upload, user: User, users: Users, x: X, 'x-circle': XCircle,
  'user-cog': UserCog, sparkles: Sparkles, settings: Settings, 'pie-chart': ChartPie, 'trending-up': TrendingUp,
  'id-card': IdCard, award: Award, 'image-up': ImageUp, 'qr-code': QrCode, star: Star, link: Link2, video: Video,
  globe: Globe, smartphone: Smartphone, 'user-plus': UserPlus, hash: Hash, image: Image, 'list-ordered': ListOrdered, key: KeyRound,
}

interface IconProps {
  name: string
  size?: number
  className?: string
}

/** Resuelve íconos por nombre para poder declararlos en configuración/mocks. */
export function Icon({ name, size = 18, className }: IconProps) {
  const Cmp = icons[name] ?? Info
  return <Cmp size={size} className={className} aria-hidden="true" />
}
