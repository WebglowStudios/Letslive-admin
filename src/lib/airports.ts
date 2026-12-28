import { api } from "@/lib/api";

export interface AirportEntry {
  iata: string;
  city: string;
  name: string;
  country: string;
  isCustom?: boolean;
}

export const CORE_AIRPORTS: AirportEntry[] = [
  // India — Major & Regional Hubs
  { iata: "DEL", city: "Delhi", name: "Indira Gandhi International Airport", country: "India" },
  { iata: "BOM", city: "Mumbai", name: "Chhatrapati Shivaji Maharaj International Airport", country: "India" },
  { iata: "BLR", city: "Bengaluru", name: "Kempegowda International Airport", country: "India" },
  { iata: "MAA", city: "Chennai", name: "Chennai International Airport", country: "India" },
  { iata: "HYD", city: "Hyderabad", name: "Rajiv Gandhi International Airport", country: "India" },
  { iata: "CCU", city: "Kolkata", name: "Netaji Subhas Chandra Bose International Airport", country: "India" },
  { iata: "PNQ", city: "Pune", name: "Pune International Airport", country: "India" },
  { iata: "KLH", city: "Kolhapur", name: "Kolhapur Airport", country: "India" },
  { iata: "AMD", city: "Ahmedabad", name: "Sardar Vallabhbhai Patel International Airport", country: "India" },
  { iata: "GOI", city: "Goa Dabolim", name: "Dabolim Airport", country: "India" },
  { iata: "GOX", city: "Goa Mopa", name: "Manohar International Airport", country: "India" },
  { iata: "COK", city: "Kochi", name: "Cochin International Airport", country: "India" },
  { iata: "TRV", city: "Thiruvananthapuram", name: "Trivandrum International Airport", country: "India" },
  { iata: "CCJ", city: "Kozhikode", name: "Calicut International Airport", country: "India" },
  { iata: "CNN", city: "Kannur", name: "Kannur International Airport", country: "India" },
  { iata: "IXE", city: "Mangaluru", name: "Mangalore International Airport", country: "India" },
  { iata: "GAU", city: "Guwahati", name: "Lokpriya Gopinath Bordoloi International Airport", country: "India" },
  { iata: "IXC", city: "Chandigarh", name: "Shaheed Bhagat Singh International Airport", country: "India" },
  { iata: "ATQ", city: "Amritsar", name: "Sri Guru Ram Dass Jee International Airport", country: "India" },
  { iata: "SXR", city: "Srinagar", name: "Sheikh ul-Alam International Airport", country: "India" },
  { iata: "IXL", city: "Leh", name: "Kushok Bakula Rimpochee Airport", country: "India" },
  { iata: "IXJ", city: "Jammu", name: "Jammu Civil Enclave", country: "India" },
  { iata: "JAI", city: "Jaipur", name: "Jaipur International Airport", country: "India" },
  { iata: "UDR", city: "Udaipur", name: "Maharana Pratap Airport", country: "India" },
  { iata: "JDH", city: "Jodhpur", name: "Jodhpur Airport", country: "India" },
  { iata: "JSA", city: "Jaisalmer", name: "Jaisalmer Airport", country: "India" },
  { iata: "LKO", city: "Lucknow", name: "Chaudhary Charan Singh International Airport", country: "India" },
  { iata: "VNS", city: "Varanasi", name: "Lal Bahadur Shastri International Airport", country: "India" },
  { iata: "AYJ", city: "Ayodhya", name: "Maharishi Valmiki International Airport", country: "India" },
  { iata: "IXD", city: "Prayagraj", name: "Prayagraj Airport", country: "India" },
  { iata: "PAT", city: "Patna", name: "Jay Prakash Narayan International Airport", country: "India" },
  { iata: "GAY", city: "Gaya", name: "Gaya Airport", country: "India" },
  { iata: "BBI", city: "Bhubaneswar", name: "Biju Patnaik International Airport", country: "India" },
  { iata: "IXB", city: "Bagdogra", name: "Bagdogra International Airport", country: "India" },
  { iata: "IXZ", city: "Port Blair", name: "Veer Savarkar International Airport", country: "India" },
  { iata: "NAG", city: "Nagpur", name: "Dr. Babasaheb Ambedkar International Airport", country: "India" },
  { iata: "IDR", city: "Indore", name: "Devi Ahilya Bai Holkar Airport", country: "India" },
  { iata: "BHO", city: "Bhopal", name: "Raja Bhoj Airport", country: "India" },
  { iata: "STV", city: "Surat", name: "Surat International Airport", country: "India" },
  { iata: "BDQ", city: "Vadodara", name: "Vadodara Airport", country: "India" },
  { iata: "HSR", city: "Rajkot", name: "Rajkot International Airport", country: "India" },
  { iata: "BHJ", city: "Bhuj", name: "Bhuj Airport", country: "India" },
  { iata: "BHU", city: "Bhavnagar", name: "Bhavnagar Airport", country: "India" },
  { iata: "DIU", city: "Diu", name: "Diu Airport", country: "India" },
  { iata: "ISK", city: "Nashik", name: "Nashik Ozar Airport", country: "India" },
  { iata: "IXU", city: "Aurangabad", name: "Chhatrapati Sambhajinagar Airport", country: "India" },
  { iata: "SAG", city: "Shirdi", name: "Shirdi International Airport", country: "India" },
  { iata: "DED", city: "Dehradun", name: "Jolly Grant Airport", country: "India" },
  { iata: "DHM", city: "Dharamshala", name: "Kangra Airport", country: "India" },
  { iata: "KUU", city: "Kullu", name: "Kullu Manali Bhuntar Airport", country: "India" },
  { iata: "SLV", city: "Shimla", name: "Shimla Airport", country: "India" },
  { iata: "VTZ", city: "Visakhapatnam", name: "Visakhapatnam International Airport", country: "India" },
  { iata: "VGA", city: "Vijayawada", name: "Vijayawada International Airport", country: "India" },
  { iata: "TIR", city: "Tirupati", name: "Tirupati International Airport", country: "India" },
  { iata: "CJB", city: "Coimbatore", name: "Coimbatore International Airport", country: "India" },
  { iata: "IXM", city: "Madurai", name: "Madurai International Airport", country: "India" },
  { iata: "TRZ", city: "Tiruchirappalli", name: "Tiruchirappalli International Airport", country: "India" },
  { iata: "RPR", city: "Raipur", name: "Swami Vivekananda Airport", country: "India" },
  { iata: "IXR", city: "Ranchi", name: "Birsa Munda Airport", country: "India" },
  { iata: "SHL", city: "Shillong", name: "Shillong Umroi Airport", country: "India" },
  { iata: "IXA", city: "Agartala", name: "Maharaja Bir Bikram Airport", country: "India" },
  { iata: "IMF", city: "Imphal", name: "Bir Tikendrajit International Airport", country: "India" },
  { iata: "AJL", city: "Aizawl", name: "Lengpui Airport", country: "India" },
  { iata: "DMU", city: "Dimapur", name: "Dimapur Airport", country: "India" },
  { iata: "DIB", city: "Dibrugarh", name: "Dibrugarh Airport", country: "India" },
  { iata: "IXS", city: "Silchar", name: "Silchar Airport", country: "India" },
  { iata: "IXG", city: "Belagavi", name: "Belagavi Airport", country: "India" },
  { iata: "HBX", city: "Hubballi", name: "Hubballi Airport", country: "India" },
  { iata: "MYQ", city: "Mysuru", name: "Mysore Airport", country: "India" },
  { iata: "AGR", city: "Agra", name: "Agra Airport", country: "India" },
  { iata: "HJR", city: "Khajuraho", name: "Khajuraho Airport", country: "India" },

  // UAE & Middle East
  { iata: "DXB", city: "Dubai", name: "Dubai International Airport", country: "UAE" },
  { iata: "DWC", city: "Dubai Al Maktoum", name: "Al Maktoum International Airport", country: "UAE" },
  { iata: "AUH", city: "Abu Dhabi", name: "Zayed International Airport", country: "UAE" },
  { iata: "SHJ", city: "Sharjah", name: "Sharjah International Airport", country: "UAE" },
  { iata: "RKT", city: "Ras Al Khaimah", name: "Ras Al Khaimah International Airport", country: "UAE" },
  { iata: "DOH", city: "Doha", name: "Hamad International Airport", country: "Qatar" },
  { iata: "MCT", city: "Muscat", name: "Muscat International Airport", country: "Oman" },
  { iata: "SLL", city: "Salalah", name: "Salalah Airport", country: "Oman" },
  { iata: "BAH", city: "Bahrain", name: "Bahrain International Airport", country: "Bahrain" },
  { iata: "KWI", city: "Kuwait City", name: "Kuwait International Airport", country: "Kuwait" },
  { iata: "RUH", city: "Riyadh", name: "King Khalid International Airport", country: "Saudi Arabia" },
  { iata: "JED", city: "Jeddah", name: "King Abdulaziz International Airport", country: "Saudi Arabia" },
  { iata: "DMM", city: "Dammam", name: "King Fahd International Airport", country: "Saudi Arabia" },
  { iata: "AMM", city: "Amman", name: "Queen Alia International Airport", country: "Jordan" },

  // Southeast Asia
  { iata: "BKK", city: "Bangkok", name: "Suvarnabhumi Airport", country: "Thailand" },
  { iata: "DMK", city: "Bangkok Don Mueang", name: "Don Mueang International Airport", country: "Thailand" },
  { iata: "HKT", city: "Phuket", name: "Phuket International Airport", country: "Thailand" },
  { iata: "KBV", city: "Krabi", name: "Krabi International Airport", country: "Thailand" },
  { iata: "CNX", city: "Chiang Mai", name: "Chiang Mai International Airport", country: "Thailand" },
  { iata: "USM", city: "Koh Samui", name: "Samui International Airport", country: "Thailand" },
  { iata: "HAN", city: "Hanoi", name: "Noi Bai International Airport", country: "Vietnam" },
  { iata: "SGN", city: "Ho Chi Minh City", name: "Tan Son Nhat International Airport", country: "Vietnam" },
  { iata: "DAD", city: "Da Nang", name: "Da Nang International Airport", country: "Vietnam" },
  { iata: "PQC", city: "Phu Quoc", name: "Phu Quoc International Airport", country: "Vietnam" },
  { iata: "CXR", city: "Nha Trang", name: "Cam Ranh International Airport", country: "Vietnam" },
  { iata: "SIN", city: "Singapore", name: "Changi Airport", country: "Singapore" },
  { iata: "KUL", city: "Kuala Lumpur", name: "Kuala Lumpur International Airport", country: "Malaysia" },
  { iata: "LGK", city: "Langkawi", name: "Langkawi International Airport", country: "Malaysia" },
  { iata: "PEN", city: "Penang", name: "Penang International Airport", country: "Malaysia" },
  { iata: "BKI", city: "Kota Kinabalu", name: "Kota Kinabalu International Airport", country: "Malaysia" },
  { iata: "DPS", city: "Bali", name: "Ngurah Rai International Airport (Denpasar)", country: "Indonesia" },
  { iata: "CGK", city: "Jakarta", name: "Soekarno-Hatta International Airport", country: "Indonesia" },
  { iata: "MNL", city: "Manila", name: "Ninoy Aquino International Airport", country: "Philippines" },
  { iata: "CEB", city: "Cebu", name: "Mactan-Cebu International Airport", country: "Philippines" },
  { iata: "REP", city: "Siem Reap", name: "Siem Reap-Angkor International Airport", country: "Cambodia" },
  { iata: "PNH", city: "Phnom Penh", name: "Phnom Penh International Airport", country: "Cambodia" },
  { iata: "LPQ", city: "Luang Prabang", name: "Luang Prabang International Airport", country: "Laos" },
  { iata: "RGN", city: "Yangon", name: "Yangon International Airport", country: "Myanmar" },

  // South Asia, Indian Ocean & East Asia
  { iata: "CMB", city: "Colombo", name: "Bandaranaike International Airport", country: "Sri Lanka" },
  { iata: "MLE", city: "Male", name: "Velana International Airport", country: "Maldives" },
  { iata: "KTM", city: "Kathmandu", name: "Tribhuvan International Airport", country: "Nepal" },
  { iata: "PKR", city: "Pokhara", name: "Pokhara International Airport", country: "Nepal" },
  { iata: "PBH", city: "Paro", name: "Paro International Airport", country: "Bhutan" },
  { iata: "DAC", city: "Dhaka", name: "Hazrat Shahjalal International Airport", country: "Bangladesh" },
  { iata: "HKG", city: "Hong Kong", name: "Hong Kong International Airport", country: "Hong Kong" },
  { iata: "MFM", city: "Macau", name: "Macau International Airport", country: "Macau" },
  { iata: "NRT", city: "Tokyo Narita", name: "Narita International Airport", country: "Japan" },
  { iata: "HND", city: "Tokyo Haneda", name: "Haneda Airport", country: "Japan" },
  { iata: "KIX", city: "Osaka", name: "Kansai International Airport", country: "Japan" },
  { iata: "ICN", city: "Seoul Incheon", name: "Incheon International Airport", country: "South Korea" },
  { iata: "CJU", city: "Jeju", name: "Jeju International Airport", country: "South Korea" },
  { iata: "TPE", city: "Taipei", name: "Taoyuan International Airport", country: "Taiwan" },
  { iata: "PVG", city: "Shanghai", name: "Shanghai Pudong International Airport", country: "China" },
  { iata: "PEK", city: "Beijing", name: "Beijing Capital International Airport", country: "China" },
  { iata: "CAN", city: "Guangzhou", name: "Guangzhou Baiyun International Airport", country: "China" },

  // Central Asia, Caucasus & Turkey
  { iata: "ALA", city: "Almaty", name: "Almaty International Airport", country: "Kazakhstan" },
  { iata: "NQZ", city: "Astana", name: "Nursultan Nazarbayev International Airport", country: "Kazakhstan" },
  { iata: "TAS", city: "Tashkent", name: "Islam Karimov Tashkent International Airport", country: "Uzbekistan" },
  { iata: "GYD", city: "Baku", name: "Heydar Aliyev International Airport", country: "Azerbaijan" },
  { iata: "TBS", city: "Tbilisi", name: "Shota Rustaveli Tbilisi International Airport", country: "Georgia" },
  { iata: "EVN", city: "Yerevan", name: "Zvartnots International Airport", country: "Armenia" },
  { iata: "IST", city: "Istanbul", name: "Istanbul Airport", country: "Turkey" },
  { iata: "SAW", city: "Istanbul Sabiha", name: "Sabiha Gokcen International Airport", country: "Turkey" },
  { iata: "AYT", city: "Antalya", name: "Antalya Airport", country: "Turkey" },
  { iata: "NAV", city: "Cappadocia", name: "Nevsehir Kapadokya Airport", country: "Turkey" },

  // Europe & UK
  { iata: "LHR", city: "London Heathrow", name: "Heathrow Airport", country: "United Kingdom" },
  { iata: "LGW", city: "London Gatwick", name: "Gatwick Airport", country: "United Kingdom" },
  { iata: "MAN", city: "Manchester", name: "Manchester Airport", country: "United Kingdom" },
  { iata: "EDI", city: "Edinburgh", name: "Edinburgh Airport", country: "United Kingdom" },
  { iata: "CDG", city: "Paris", name: "Charles de Gaulle Airport", country: "France" },
  { iata: "ORY", city: "Paris Orly", name: "Paris Orly Airport", country: "France" },
  { iata: "NCE", city: "Nice", name: "Nice Cote d'Azur Airport", country: "France" },
  { iata: "AMS", city: "Amsterdam", name: "Amsterdam Airport Schiphol", country: "Netherlands" },
  { iata: "FRA", city: "Frankfurt", name: "Frankfurt Airport", country: "Germany" },
  { iata: "MUC", city: "Munich", name: "Munich Airport", country: "Germany" },
  { iata: "BER", city: "Berlin", name: "Berlin Brandenburg Airport", country: "Germany" },
  { iata: "ZRH", city: "Zurich", name: "Zurich Airport", country: "Switzerland" },
  { iata: "GVA", city: "Geneva", name: "Geneva Airport", country: "Switzerland" },
  { iata: "VIE", city: "Vienna", name: "Vienna International Airport", country: "Austria" },
  { iata: "PRG", city: "Prague", name: "Vaclav Havel Airport Prague", country: "Czech Republic" },
  { iata: "BUD", city: "Budapest", name: "Budapest Ferenc Liszt International Airport", country: "Hungary" },
  { iata: "FCO", city: "Rome", name: "Leonardo da Vinci-Fiumicino Airport", country: "Italy" },
  { iata: "MXP", city: "Milan", name: "Milan Malpensa Airport", country: "Italy" },
  { iata: "VCE", city: "Venice", name: "Venice Marco Polo Airport", country: "Italy" },
  { iata: "MAD", city: "Madrid", name: "Adolfo Suarez Madrid-Barajas Airport", country: "Spain" },
  { iata: "BCN", city: "Barcelona", name: "Josep Tarradellas Barcelona-El Prat Airport", country: "Spain" },
  { iata: "LIS", city: "Lisbon", name: "Humberto Delgado Airport", country: "Portugal" },
  { iata: "ATH", city: "Athens", name: "Athens International Airport", country: "Greece" },
  { iata: "JTR", city: "Santorini", name: "Santorini International Airport", country: "Greece" },
  { iata: "JMK", city: "Mykonos", name: "Mykonos Airport", country: "Greece" },
  { iata: "BRU", city: "Brussels", name: "Brussels Airport", country: "Belgium" },
  { iata: "CPH", city: "Copenhagen", name: "Copenhagen Airport", country: "Denmark" },
  { iata: "ARN", city: "Stockholm", name: "Stockholm Arlanda Airport", country: "Sweden" },
  { iata: "OSL", city: "Oslo", name: "Oslo Gardermoen Airport", country: "Norway" },
  { iata: "HEL", city: "Helsinki", name: "Helsinki-Vantaa Airport", country: "Finland" },
  { iata: "KEF", city: "Reykjavik", name: "Keflavik International Airport", country: "Iceland" },
  { iata: "DUB", city: "Dublin", name: "Dublin Airport", country: "Ireland" },

  // Africa, Americas & Oceania
  { iata: "MRU", city: "Mauritius", name: "Sir Seewoosagur Ramgoolam International Airport", country: "Mauritius" },
  { iata: "SEZ", city: "Mahe Seychelles", name: "Seychelles International Airport", country: "Seychelles" },
  { iata: "CAI", city: "Cairo", name: "Cairo International Airport", country: "Egypt" },
  { iata: "NBO", city: "Nairobi", name: "Jomo Kenyatta International Airport", country: "Kenya" },
  { iata: "ZNZ", city: "Zanzibar", name: "Abeid Amani Karume International Airport", country: "Tanzania" },
  { iata: "CPT", city: "Cape Town", name: "Cape Town International Airport", country: "South Africa" },
  { iata: "JNB", city: "Johannesburg", name: "O. R. Tambo International Airport", country: "South Africa" },
  { iata: "CMN", city: "Casablanca", name: "Mohammed V International Airport", country: "Morocco" },
  { iata: "RAK", city: "Marrakech", name: "Marrakech Menara Airport", country: "Morocco" },
  { iata: "JFK", city: "New York JFK", name: "John F. Kennedy International Airport", country: "USA" },
  { iata: "EWR", city: "Newark", name: "Newark Liberty International Airport", country: "USA" },
  { iata: "LAX", city: "Los Angeles", name: "Los Angeles International Airport", country: "USA" },
  { iata: "SFO", city: "San Francisco", name: "San Francisco International Airport", country: "USA" },
  { iata: "ORD", city: "Chicago", name: "O'Hare International Airport", country: "USA" },
  { iata: "MIA", city: "Miami", name: "Miami International Airport", country: "USA" },
  { iata: "YYZ", city: "Toronto", name: "Toronto Pearson International Airport", country: "Canada" },
  { iata: "YVR", city: "Vancouver", name: "Vancouver International Airport", country: "Canada" },
  { iata: "SYD", city: "Sydney", name: "Sydney Kingsford Smith Airport", country: "Australia" },
  { iata: "MEL", city: "Melbourne", name: "Melbourne Airport", country: "Australia" },
  { iata: "BNE", city: "Brisbane", name: "Brisbane Airport", country: "Australia" },
  { iata: "AKL", city: "Auckland", name: "Auckland Airport", country: "New Zealand" },
  { iata: "ZQN", city: "Queenstown", name: "Queenstown Airport", country: "New Zealand" },
];

export const AIRPORTS = CORE_AIRPORTS;

const CUSTOM_AIRPORTS_STORAGE_KEY = "letslive_custom_airports_v1";

type CompactGlobalAirport = {
  i: string;
  c: string;
  n: string;
  k: string;
};

let customAirports: AirportEntry[] = [];
let globalAirports: AirportEntry[] = [];
let globalLoaded = false;
let globalLoading = false;
let customLoadedFromServer = false;
let storageHydrated = false;
let loadPromise: Promise<void> | null = null;
let cachedCatalog: AirportEntry[] | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  cachedCatalog = null;
  listeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore subscriber errors
    }
  });
}

function hydrateCustomFromStorage() {
  if (storageHydrated || typeof window === "undefined") return;
  storageHydrated = true;
  try {
    const raw = window.localStorage.getItem(CUSTOM_AIRPORTS_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      customAirports = parsed
        .filter((x) => x && typeof x.iata === "string" && typeof x.city === "string")
        .map((x) => ({
          iata: x.iata.trim().toUpperCase(),
          city: x.city.trim(),
          name: (x.name || `${x.city} Airport`).trim(),
          country: (x.country || "Custom").trim(),
          isCustom: true,
        }));
      cachedCatalog = null;
    }
  } catch {
    // ignore storage errors
  }
}

function persistCustomToStorage(list: AirportEntry[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CUSTOM_AIRPORTS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

function mergeCustomAirports(entries: AirportEntry[]) {
  const map = new Map<string, AirportEntry>();
  for (const item of entries) {
    const iata = item.iata.trim().toUpperCase();
    const city = item.city.trim();
    if (!iata || !city) continue;
    const key = `${iata}::${city.toLowerCase()}`;
    map.set(key, {
      iata,
      city,
      name: (item.name || `${city} Airport`).trim(),
      country: (item.country || "Custom").trim(),
      isCustom: true,
    });
  }
  customAirports = Array.from(map.values());
  persistCustomToStorage(customAirports);
  notifyListeners();
}

export function getAirportCatalog(): AirportEntry[] {
  hydrateCustomFromStorage();
  if (cachedCatalog) return cachedCatalog;

  const byIata = new Map<string, AirportEntry>();

  // Priority: custom overrides curated hubs overrides global dataset
  for (const a of customAirports) {
    const code = a.iata.toUpperCase();
    if (code && !byIata.has(code)) {
      byIata.set(code, { ...a, isCustom: true });
    }
  }
  for (const a of CORE_AIRPORTS) {
    const code = a.iata.toUpperCase();
    if (code && !byIata.has(code)) {
      byIata.set(code, a);
    }
  }
  for (const a of globalAirports) {
    const code = a.iata.toUpperCase();
    if (code && !byIata.has(code)) {
      byIata.set(code, a);
    }
  }

  cachedCatalog = Array.from(byIata.values());
  return cachedCatalog;
}

export function getAirportStats() {
  const catalog = getAirportCatalog();
  return {
    totalCatalog: catalog.length,
    isGlobalLoaded: globalLoaded,
    isLoading: globalLoading,
    customCount: customAirports.length,
  };
}

export function subscribeAirports(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export async function loadGlobalAirports(force = false): Promise<void> {
  if (typeof window === "undefined") return;
  hydrateCustomFromStorage();

  if (globalLoaded && customLoadedFromServer && !force) return;
  if (loadPromise && !force) return loadPromise;

  globalLoading = true;
  notifyListeners();

  loadPromise = (async () => {
    const fetchGlobal =
      !globalLoaded || force
        ? fetch("/data/airports.json", { cache: "force-cache" })
            .then(async (res) => {
              if (!res.ok) throw new Error(`HTTP ${res.status}`);
              const raw = (await res.json()) as CompactGlobalAirport[];
              if (Array.isArray(raw)) {
                globalAirports = raw
                  .filter((r) => r && r.i && (r.c || r.n))
                  .map((r) => ({
                    iata: r.i.toUpperCase(),
                    city: r.c || r.n,
                    name: r.n || `${r.c} Airport`,
                    country: r.k || "",
                  }));
                globalLoaded = true;
              }
            })
            .catch(() => {
              // Keep CORE_AIRPORTS + custom fallback if offline
            })
        : Promise.resolve();

    const fetchCustom =
      !customLoadedFromServer || force
        ? api
            .get("/operations/custom-airports")
            .then((res) => {
              const rows = Array.isArray(res?.data) ? res.data : [];
              customLoadedFromServer = true;
              if (rows.length > 0 || customAirports.length === 0) {
                mergeCustomAirports([...rows, ...customAirports]);
              }
            })
            .catch(() => {
              // Silently keep localStorage custom airports if unauthenticated/offline
            })
        : Promise.resolve();

    await Promise.allSettled([fetchGlobal, fetchCustom]);
  })().finally(() => {
    globalLoading = false;
    loadPromise = null;
    notifyListeners();
  });

  return loadPromise;
}

export async function saveCustomAirport(input: {
  iata: string;
  city: string;
  name?: string;
  country?: string;
}): Promise<{ entry: AirportEntry; synced: boolean }> {
  hydrateCustomFromStorage();
  const cleanIata = input.iata.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
  const cleanCity = input.city.trim().slice(0, 120);
  const cleanName = (input.name || "").trim().slice(0, 200) || `${cleanCity} Airport`;
  const cleanCountry = (input.country || "").trim().slice(0, 100) || "Custom";

  if (!cleanIata || !cleanCity) {
    throw new Error("Both City and IATA/Airport Code are required");
  }

  let entry: AirportEntry = {
    iata: cleanIata,
    city: cleanCity,
    name: cleanName,
    country: cleanCountry,
    isCustom: true,
  };

  // Update local cache + localStorage immediately so it's usable offline or online
  mergeCustomAirports([entry, ...customAirports]);

  try {
    const res = await api.post("/operations/custom-airports", {
      iata: cleanIata,
      city: cleanCity,
      name: cleanName,
      country: cleanCountry,
    });
    if (res?.data?.iata && res?.data?.city) {
      entry = {
        iata: String(res.data.iata).toUpperCase(),
        city: String(res.data.city),
        name: String(res.data.name || cleanName),
        country: String(res.data.country || cleanCountry),
        isCustom: true,
      };
      mergeCustomAirports([entry, ...customAirports]);
    }
    return { entry, synced: true };
  } catch {
    return { entry, synced: false };
  }
}

export function formatAirportValue(airport: AirportEntry): string {
  const name = (airport.name || "").trim();
  const city = (airport.city || "").trim();
  const iata = (airport.iata || "").trim().toUpperCase();
  if (!name) return city ? `${city}${iata ? ` (${iata})` : ""}` : iata;
  if (!city) return `${name}${iata ? ` (${iata})` : ""}`;
  const label = name.toLowerCase().includes(city.toLowerCase()) ? name : `${name}, ${city}`;
  return iata ? `${label} (${iata})` : label;
}

export function findAirportByValue(rawValue: string): AirportEntry | null {
  const raw = (rawValue || "").trim();
  if (!raw) return null;
  const catalog = getAirportCatalog();
  const q = raw.toLowerCase();

  // Match explicit "(IATA)" code first
  const parenCodeMatch = q.match(/\(([a-z0-9]{2,6})\)\s*$/i);
  if (parenCodeMatch) {
    const code = parenCodeMatch[1].toLowerCase();
    const hit = catalog.find((a) => a.iata.toLowerCase() === code);
    if (hit) return hit;
  }

  // Exact IATA / city / full name match
  const exact = catalog.find(
    (a) =>
      a.iata.toLowerCase() === q ||
      a.name.toLowerCase() === q ||
      `${a.city} (${a.iata})`.toLowerCase() === q ||
      formatAirportValue(a).toLowerCase() === q
  );
  return exact || null;
}

export interface AirportSearchResult {
  items: AirportEntry[];
  totalMatches: number;
  totalCatalog: number;
  isGlobalLoaded: boolean;
  isLoading: boolean;
}

export function searchAirportsWithMeta(query: string, limit = 60): AirportSearchResult {
  const catalog = getAirportCatalog();
  const q = query.trim().toLowerCase();

  if (!q) {
    const defaultItems = [...customAirports, ...CORE_AIRPORTS];
    const seen = new Set<string>();
    const deduped: AirportEntry[] = [];
    for (const a of defaultItems) {
      const code = a.iata.toUpperCase();
      if (!seen.has(code)) {
        seen.add(code);
        deduped.push(a);
      }
    }
    if (deduped.length < limit) {
      for (const a of catalog) {
        const code = a.iata.toUpperCase();
        if (!seen.has(code)) {
          seen.add(code);
          deduped.push(a);
          if (deduped.length >= limit) break;
        }
      }
    }
    return {
      items: deduped.slice(0, limit),
      totalMatches: catalog.length,
      totalCatalog: catalog.length,
      isGlobalLoaded: globalLoaded,
      isLoading: globalLoading,
    };
  }

  // Extract trailing IATA code if user already has e.g. "Mumbai (BOM)" or "Kolhapur (KLH)"
  const parenCodeMatch = q.match(/\(([a-z0-9]{2,5})[^)]*\)$/i);
  const codeHint = parenCodeMatch ? parenCodeMatch[1].toLowerCase() : "";

  const scored: { airport: AirportEntry; score: number }[] = [];
  for (const a of catalog) {
    const iata = a.iata.toLowerCase();
    const city = a.city.toLowerCase();
    const name = a.name.toLowerCase();
    const country = a.country.toLowerCase();
    const formatted = `${city} (${iata})`;

    let score = -1;
    if (iata === q || (codeHint && iata === codeHint)) score = 100;
    else if (iata.startsWith(q)) score = 92;
    else if (city.startsWith(q)) score = 85;
    else if (formatted.startsWith(q)) score = 80;
    else if (city.includes(q)) score = 65;
    else if (iata.includes(q)) score = 55;
    else if (name.includes(q)) score = 45;
    else if (country.includes(q)) score = 30;

    if (score >= 0) {
      scored.push({
        airport: a,
        score: score + (a.isCustom ? 3 : 0),
      });
    }
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      a.airport.city.localeCompare(b.airport.city) ||
      a.airport.iata.localeCompare(b.airport.iata)
  );

  return {
    items: scored.slice(0, limit).map((s) => s.airport),
    totalMatches: scored.length,
    totalCatalog: catalog.length,
    isGlobalLoaded: globalLoaded,
    isLoading: globalLoading,
  };
}

export function searchAirports(query: string, limit = 60): AirportEntry[] {
  return searchAirportsWithMeta(query, limit).items;
}
