import { create } from 'zustand';
import { createJSONStorage, persist, StateStorage } from 'zustand/middleware';

const memoryStorageFallback = new Map<string, string>();

/**
 * Safari-safe storage wrapper: falls back to in-memory storage if window.localStorage
 * throws SecurityError (restricted cookies/storage) or QuotaExceededError.
 */
const safeStorage: StateStorage = {
  getItem: (name: string): string | null => {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(name);
    } catch {
      return memoryStorageFallback.get(name) ?? null;
    }
  },
  setItem: (name: string, value: string): void => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(name, value);
    } catch {
      memoryStorageFallback.set(name, value);
    }
  },
  removeItem: (name: string): void => {
    memoryStorageFallback.delete(name);
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Ignore storage removal failure in restricted browser contexts
    }
  },
};
import {
  Location,
  Experience,
  WishlistItem,
  AIRecommendation,
  Category,
  Adventure,
  AdventureDestination,
  AIConversationThread,
  UserPreferences,
} from '@/types';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: '1', name: 'Adventure', slug: 'adventure', icon: '🏔️', is_default: true, user_id: null, created_at: '' },
  { id: '2', name: 'Nature', slug: 'nature', icon: '🌿', is_default: true, user_id: null, created_at: '' },
  { id: '3', name: 'Food & Dining', slug: 'food-dining', icon: '🍽️', is_default: true, user_id: null, created_at: '' },
  { id: '4', name: 'Travel', slug: 'travel', icon: '✈️', is_default: true, user_id: null, created_at: '' },
  { id: '5', name: 'Sports', slug: 'sports', icon: '⚽', is_default: true, user_id: null, created_at: '' },
  { id: '6', name: 'Entertainment', slug: 'entertainment', icon: '🎭', is_default: true, user_id: null, created_at: '' },
  { id: '7', name: 'Culture', slug: 'culture', icon: '🏛️', is_default: true, user_id: null, created_at: '' },
  { id: '8', name: 'Architecture', slug: 'architecture', icon: '🏗️', is_default: true, user_id: null, created_at: '' },
  { id: '9', name: 'Technology', slug: 'technology', icon: '💻', is_default: true, user_id: null, created_at: '' },
  { id: '10', name: 'Events', slug: 'events', icon: '🎉', is_default: true, user_id: null, created_at: '' },
  { id: '11', name: 'Education', slug: 'education', icon: '📚', is_default: true, user_id: null, created_at: '' },
  { id: '12', name: 'Wildlife', slug: 'wildlife', icon: '🦁', is_default: true, user_id: null, created_at: '' },
  { id: '13', name: 'Photography', slug: 'photography', icon: '📷', is_default: true, user_id: null, created_at: '' },
  { id: '14', name: 'Personal Milestones', slug: 'personal-milestones', icon: '⭐', is_default: true, user_id: null, created_at: '' },
  { id: '15', name: 'Other', slug: 'other', icon: '📌', is_default: true, user_id: null, created_at: '' },
];

export interface FlyToTarget {
  latitude: number;
  longitude: number;
  altitude?: number;
  pitch?: number;
}

interface AtlasState {
  // Navigation & UI
  isSidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;

  // Active Modals
  isExperienceModalOpen: boolean;
  setExperienceModalOpen: (open: boolean) => void;
  isWishlistModalOpen: boolean;
  setWishlistModalOpen: (open: boolean) => void;
  editingExperience: Experience | null;
  setEditingExperience: (exp: Experience | null) => void;
  editingWishlistItem: WishlistItem | null;
  setEditingWishlistItem: (item: WishlistItem | null) => void;
  convertingWishlistToExperience: WishlistItem | null;
  setConvertingWishlistToExperience: (item: WishlistItem | null) => void;
  pendingLocation: { latitude: number; longitude: number; name?: string; city?: string; country?: string; venue?: string } | null;
  setPendingLocation: (loc: { latitude: number; longitude: number; name?: string; city?: string; country?: string; venue?: string } | null) => void;

  // Globe Selected Location & Camera
  selectedLocation: Location | null;
  setSelectedLocation: (loc: Location | null) => void;
  flyToTarget: FlyToTarget | null;
  setFlyToTarget: (target: FlyToTarget | null) => void;

  // Filters
  filterType: 'all' | 'experienced' | 'wishlist';
  setFilterType: (type: 'all' | 'experienced' | 'wishlist') => void;
  selectedCategory: string | null;
  setSelectedCategory: (catId: string | null) => void;
  selectedYear: number | null;
  setSelectedYear: (year: number | null) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  // Data Store (Persisted in LocalStorage for guest mode & offline, synced with Supabase when logged in)
  locations: Location[];
  experiences: Experience[];
  wishlistItems: WishlistItem[];
  categories: Category[];
  recommendations: AIRecommendation[];

  // Actions for data
  setLocations: (locations: Location[]) => void;
  addLocation: (location: Location) => void;
  setExperiences: (experiences: Experience[]) => void;
  addExperience: (experience: Experience) => void;
  updateExperience: (id: string, updates: Partial<Experience>) => void;
  deleteExperience: (id: string) => void;

  setWishlistItems: (items: WishlistItem[]) => void;
  addWishlistItem: (item: WishlistItem) => void;
  updateWishlistItem: (id: string, updates: Partial<WishlistItem>) => void;
  deleteWishlistItem: (id: string) => void;

  setCategories: (categories: Category[]) => void;
  addCategory: (category: Category) => void;

  setRecommendations: (recs: AIRecommendation[]) => void;
  saveRecommendationToWishlist: (recOrId: string | AIRecommendation) => void;

  // Adventures & Itineraries
  adventures: Adventure[];
  selectedAdventure: Adventure | null;
  setAdventures: (adventures: Adventure[]) => void;
  addAdventure: (adventure: Adventure) => void;
  updateAdventure: (id: string, updates: Partial<Adventure>) => void;
  deleteAdventure: (id: string) => void;
  setSelectedAdventure: (adventure: Adventure | null) => void;
  addDestinationToAdventure: (adventureId: string, destination: AdventureDestination) => void;
  updateAdventureDestination: (adventureId: string, destId: string, updates: Partial<AdventureDestination>) => void;
  deleteAdventureDestination: (adventureId: string, destId: string) => void;

  // AI Conversations
  conversations: AIConversationThread[];
  activeConversationId: string | null;
  setConversations: (conversations: AIConversationThread[]) => void;
  saveConversation: (conversation: AIConversationThread) => void;
  setActiveConversationId: (id: string | null) => void;
  deleteConversation: (id: string) => void;

  // User Preferences
  userPreferences: UserPreferences | null;
  setUserPreferences: (prefs: Partial<UserPreferences>) => void;

  resetStore: () => void;
}

export const useAtlasStore = create<AtlasState>()(
  persist(
    (set, get) => ({
      isSidebarCollapsed: false,
      setSidebarCollapsed: (collapsed) => set({ isSidebarCollapsed: collapsed }),
      toggleSidebar: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),

      isExperienceModalOpen: false,
      setExperienceModalOpen: (open) => set({ isExperienceModalOpen: open }),
      isWishlistModalOpen: false,
      setWishlistModalOpen: (open) => set({ isWishlistModalOpen: open }),
      editingExperience: null,
      setEditingExperience: (exp) => set({ editingExperience: exp }),
      editingWishlistItem: null,
      setEditingWishlistItem: (item) => set({ editingWishlistItem: item }),
      convertingWishlistToExperience: null,
      setConvertingWishlistToExperience: (item) => set({ convertingWishlistToExperience: item }),
      pendingLocation: null,
      setPendingLocation: (loc) => set({ pendingLocation: loc }),

      selectedLocation: null,
      setSelectedLocation: (loc) => set({ selectedLocation: loc }),
      flyToTarget: null,
      setFlyToTarget: (target) => set({ flyToTarget: target }),

      filterType: 'all',
      setFilterType: (type) => set({ filterType: type }),
      selectedCategory: null,
      setSelectedCategory: (catId) => set({ selectedCategory: catId }),
      selectedYear: null,
      setSelectedYear: (year) => set({ selectedYear: year }),
      searchQuery: '',
      setSearchQuery: (query) => set({ searchQuery: query }),

      locations: [],
      experiences: [],
      wishlistItems: [],
      categories: DEFAULT_CATEGORIES,
      recommendations: [],
      adventures: [],
      selectedAdventure: null,
      conversations: [],
      activeConversationId: null,

      userPreferences: {
        id: 'default-prefs',
        user_id: 'guest',
        favorite_categories: [],
        interests: [],
        preferred_distance_km: 50,
        travel_budget: 'moderate',
        home_latitude: null,
        home_longitude: null,
        ai_personalization: true,
        location_permission: false,
        default_privacy: 'private',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      setUserPreferences: (prefs) =>
        set((state) => ({
          userPreferences: state.userPreferences
            ? { ...state.userPreferences, ...prefs, updated_at: new Date().toISOString() }
            : ({
                id: 'default-prefs',
                user_id: 'guest',
                favorite_categories: [],
                interests: [],
                preferred_distance_km: 50,
                travel_budget: 'moderate',
                home_latitude: null,
                home_longitude: null,
                ai_personalization: true,
                location_permission: false,
                default_privacy: 'private',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
                ...prefs,
              } as UserPreferences),
        })),

      setLocations: (locations) => set({ locations }),
      addLocation: (location) => {
        const existing = get().locations.find(
          (l) =>
            (l.place_id && l.place_id === location.place_id) ||
            (Math.abs(l.latitude - location.latitude) < 0.0001 && Math.abs(l.longitude - location.longitude) < 0.0001)
        );
        if (!existing) {
          set((state) => ({ locations: [...state.locations, location] }));
        }
      },

      setExperiences: (experiences) => set({ experiences }),
      addExperience: (experience) => {
        if (experience.location) {
          get().addLocation(experience.location);
        }
        set((state) => ({ experiences: [experience, ...state.experiences] }));
      },
      updateExperience: (id, updates) => {
        set((state) => ({
          experiences: state.experiences.map((exp) =>
            exp.id === id ? { ...exp, ...updates, updated_at: new Date().toISOString() } : exp
          ),
        }));
      },
      deleteExperience: (id) => {
        set((state) => ({
          experiences: state.experiences.filter((exp) => exp.id !== id),
        }));
      },

      setWishlistItems: (items) => set({ wishlistItems: items }),
      addWishlistItem: (item) => {
        if (item.location) {
          get().addLocation(item.location);
        }
        set((state) => ({ wishlistItems: [item, ...state.wishlistItems] }));
      },
      updateWishlistItem: (id, updates) => {
        set((state) => ({
          wishlistItems: state.wishlistItems.map((item) =>
            item.id === id ? { ...item, ...updates, updated_at: new Date().toISOString() } : item
          ),
        }));
      },
      deleteWishlistItem: (id) => {
        set((state) => ({
          wishlistItems: state.wishlistItems.filter((item) => item.id !== id),
        }));
      },

      setCategories: (categories) => set({ categories }),
      addCategory: (category) => {
        set((state) => ({ categories: [...state.categories, category] }));
      },

      setRecommendations: (recommendations) => set({ recommendations }),
      saveRecommendationToWishlist: (recOrId) => {
        let rec: AIRecommendation | undefined;
        if (typeof recOrId === 'string') {
          rec = get().recommendations.find((r) => r.id === recOrId);
        } else {
          rec = recOrId;
        }
        if (!rec) return;

        let locId: string | null = null;
        let targetLoc: Location | undefined = undefined;

        if (rec.latitude && rec.longitude) {
          const existingLoc = get().locations.find(
            (l) => Math.abs(l.latitude - rec.latitude!) < 0.001 && Math.abs(l.longitude - rec.longitude!) < 0.001
          );
          if (existingLoc) {
            locId = existingLoc.id;
            targetLoc = existingLoc;
          } else {
            const newLoc: Location = {
              id: `loc-${Date.now()}`,
              name: rec.location_name,
              city: null,
              country: '',
              venue: null,
              latitude: rec.latitude,
              longitude: rec.longitude,
              place_id: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };
            get().addLocation(newLoc);
            locId = newLoc.id;
            targetLoc = newLoc;
          }
        }

        const newWishlist: WishlistItem = {
          id: `wish-${Date.now()}`,
          user_id: 'guest-user',
          title: rec.title,
          location_id: locId,
          description: `${rec.description}\n\nWhy recommended: ${rec.reason}`,
          category_id: '1',
          priority: 'high',
          estimated_budget: null,
          notes: rec.reason,
          source: 'AI Companion Recommendation',
          reference_image_url: rec.image_url,
          is_completed: false,
          completed_experience_id: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          location: targetLoc,
        };

        get().addWishlistItem(newWishlist);

        if (targetLoc) {
          get().setFlyToTarget({
            latitude: targetLoc.latitude,
            longitude: targetLoc.longitude,
            altitude: 400000,
          });
        }

        set((state) => ({
          recommendations: state.recommendations.map((r) =>
            r.id === rec!.id ? { ...r, is_saved: true } : r
          ),
        }));
      },

      // Adventures Actions
      setAdventures: (adventures) => set({ adventures }),
      addAdventure: (adventure) => {
        // Also ensure any destination locations are registered in locations
        if (adventure.destinations) {
          adventure.destinations.forEach((dest) => {
            if (dest.latitude !== undefined && dest.longitude !== undefined) {
              get().addLocation({
                id: dest.location_id || `loc-dest-${dest.id}`,
                name: dest.name,
                city: dest.city || null,
                country: dest.country,
                venue: null,
                latitude: dest.latitude,
                longitude: dest.longitude,
                place_id: null,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              });
            }
          });
        }
        set((state) => ({
          adventures: [adventure, ...state.adventures.filter((a) => a.id !== adventure.id)],
          selectedAdventure: adventure,
        }));
      },
      updateAdventure: (id, updates) => {
        set((state) => ({
          adventures: state.adventures.map((a) =>
            a.id === id ? { ...a, ...updates, updated_at: new Date().toISOString() } : a
          ),
          selectedAdventure:
            state.selectedAdventure?.id === id
              ? { ...state.selectedAdventure, ...updates, updated_at: new Date().toISOString() }
              : state.selectedAdventure,
        }));
      },
      deleteAdventure: (id) => {
        set((state) => ({
          adventures: state.adventures.filter((a) => a.id !== id),
          selectedAdventure: state.selectedAdventure?.id === id ? null : state.selectedAdventure,
        }));
      },
      setSelectedAdventure: (adventure) => set({ selectedAdventure: adventure }),
      addDestinationToAdventure: (adventureId, destination) => {
        set((state) => {
          const adventure = state.adventures.find((a) => a.id === adventureId);
          if (!adventure) return state;
          const currentDestinations = adventure.destinations || [];
          const updatedDestinations = [...currentDestinations, destination].sort(
            (a, b) => a.order_index - b.order_index
          );
          const updatedAdventure = {
            ...adventure,
            destinations: updatedDestinations,
            updated_at: new Date().toISOString(),
          };
          return {
            adventures: state.adventures.map((a) => (a.id === adventureId ? updatedAdventure : a)),
            selectedAdventure:
              state.selectedAdventure?.id === adventureId ? updatedAdventure : state.selectedAdventure,
          };
        });
      },
      updateAdventureDestination: (adventureId, destId, updates) => {
        set((state) => {
          const adventure = state.adventures.find((a) => a.id === adventureId);
          if (!adventure || !adventure.destinations) return state;
          const updatedDestinations = adventure.destinations.map((d) =>
            d.id === destId ? { ...d, ...updates, updated_at: new Date().toISOString() } : d
          );
          const updatedAdventure = {
            ...adventure,
            destinations: updatedDestinations,
            updated_at: new Date().toISOString(),
          };
          return {
            adventures: state.adventures.map((a) => (a.id === adventureId ? updatedAdventure : a)),
            selectedAdventure:
              state.selectedAdventure?.id === adventureId ? updatedAdventure : state.selectedAdventure,
          };
        });
      },
      deleteAdventureDestination: (adventureId, destId) => {
        set((state) => {
          const adventure = state.adventures.find((a) => a.id === adventureId);
          if (!adventure || !adventure.destinations) return state;
          const updatedDestinations = adventure.destinations.filter((d) => d.id !== destId);
          const updatedAdventure = {
            ...adventure,
            destinations: updatedDestinations,
            updated_at: new Date().toISOString(),
          };
          return {
            adventures: state.adventures.map((a) => (a.id === adventureId ? updatedAdventure : a)),
            selectedAdventure:
              state.selectedAdventure?.id === adventureId ? updatedAdventure : state.selectedAdventure,
          };
        });
      },

      // Conversations Actions
      setConversations: (conversations) => set({ conversations }),
      saveConversation: (conversation) => {
        set((state) => {
          const existingIdx = state.conversations.findIndex((c) => c.id === conversation.id);
          let newConversations: AIConversationThread[];
          if (existingIdx >= 0) {
            newConversations = [...state.conversations];
            newConversations[existingIdx] = conversation;
          } else {
            newConversations = [conversation, ...state.conversations];
          }
          return {
            conversations: newConversations,
            activeConversationId: conversation.id,
          };
        });
      },
      setActiveConversationId: (id) => set({ activeConversationId: id }),
      deleteConversation: (id) => {
        set((state) => ({
          conversations: state.conversations.filter((c) => c.id !== id),
          activeConversationId: state.activeConversationId === id ? null : state.activeConversationId,
        }));
      },

      resetStore: () => {
        set({
          locations: [],
          experiences: [],
          wishlistItems: [],
          recommendations: [],
          adventures: [],
          selectedAdventure: null,
          conversations: [],
          activeConversationId: null,
          selectedLocation: null,
          flyToTarget: null,
          editingExperience: null,
          editingWishlistItem: null,
          pendingLocation: null,
          searchQuery: '',
          selectedCategory: null,
          selectedYear: null,
        });
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.removeItem('atlas_user_cache_v1');
          } catch {
            // Ignore restricted storage contexts
          }
          memoryStorageFallback.delete('atlas_user_cache_v1');
        }
      },
    }),
    {
      name: 'atlas_user_cache_v1',
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        locations: state.locations,
        experiences: state.experiences,
        wishlistItems: state.wishlistItems,
        categories: state.categories,
        adventures: state.adventures,
        conversations: state.conversations,
        userPreferences: state.userPreferences,
      }),
    }
  )
);
