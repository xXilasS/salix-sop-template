/**
 * 🚀 ULTRA-FAST API SERVICE
 * Optimized for 50-100ms response times
 */

import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';

// 🔥 OPTIMIZATION 1: Request/Response Interceptors with Caching
class OptimizedAPIService {
  private api: AxiosInstance;
  private cache: Map<string, { data: any; timestamp: number; ttl: number }>;
  private requestQueue: Map<string, Promise<any>>;

  constructor() {
    this.cache = new Map();
    this.requestQueue = new Map();
    
    this.api = axios.create({
      baseURL: import.meta.env.VITE_API_URL || '/api',
      timeout: 5000, // 5 second timeout
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Encoding': 'gzip, deflate, br', // Enable compression
        'Connection': 'keep-alive', // Reuse connections
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // 🔥 REQUEST INTERCEPTOR: Add performance headers
    this.api.interceptors.request.use(
      (config) => {
        // Add request timestamp for timing
        config.metadata = { startTime: Date.now() };
        
        // Add auth token if available
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        
        // Enable HTTP/2 if available
        config.headers['Upgrade-Insecure-Requests'] = '1';
        
        return config;
      },
      (error) => Promise.reject(error)
    );

    // 🔥 RESPONSE INTERCEPTOR: Cache and timing
    this.api.interceptors.response.use(
      (response) => {
        // Calculate request time
        const endTime = Date.now();
        const startTime = response.config.metadata?.startTime || endTime;
        const requestTime = endTime - startTime;
        
        // Log performance
        if (requestTime < 100) {
          console.log(`⚡ Fast API call: ${response.config.url} (${requestTime}ms)`);
        } else if (requestTime > 500) {
          console.warn(`🐌 Slow API call: ${response.config.url} (${requestTime}ms)`);
        }
        
        // Add timing to response
        response.data.clientRequestTime = `${requestTime}ms`;
        
        return response;
      },
      (error) => {
        // Calculate error time
        const endTime = Date.now();
        const startTime = error.config?.metadata?.startTime || endTime;
        const requestTime = endTime - startTime;
        
        console.error(`❌ API error: ${error.config?.url} (${requestTime}ms)`, error.message);
        return Promise.reject(error);
      }
    );
  }

  // 🔥 OPTIMIZATION 2: Smart Caching with TTL
  private getCacheKey(url: string, params?: any): string {
    return `${url}_${JSON.stringify(params || {})}`;
  }

  private isValidCache(cacheKey: string): boolean {
    const cached = this.cache.get(cacheKey);
    if (!cached) return false;
    
    const now = Date.now();
    return (now - cached.timestamp) < cached.ttl;
  }

  private setCache(cacheKey: string, data: any, ttlSeconds: number = 30): void {
    this.cache.set(cacheKey, {
      data,
      timestamp: Date.now(),
      ttl: ttlSeconds * 1000
    });
  }

  // 🔥 OPTIMIZATION 3: Request Deduplication
  private async makeRequest<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    url: string,
    data?: any,
    config?: AxiosRequestConfig,
    cacheTTL?: number
  ): Promise<T> {
    const cacheKey = this.getCacheKey(url, { method, data, ...config?.params });
    
    // Check cache for GET requests
    if (method === 'GET' && this.isValidCache(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      console.log(`💾 Cache hit: ${url}`);
      return cached!.data;
    }
    
    // Check if same request is already in flight (deduplication)
    if (this.requestQueue.has(cacheKey)) {
      console.log(`🔄 Request deduplication: ${url}`);
      return this.requestQueue.get(cacheKey)!;
    }
    
    // Make the request
    const requestPromise = this.api.request<T>({
      method,
      url,
      data,
      ...config
    }).then(response => {
      // Cache GET requests
      if (method === 'GET' && cacheTTL) {
        this.setCache(cacheKey, response.data, cacheTTL);
      }
      
      // Remove from queue
      this.requestQueue.delete(cacheKey);
      
      return response.data;
    }).catch(error => {
      // Remove from queue on error
      this.requestQueue.delete(cacheKey);
      throw error;
    });
    
    // Add to queue
    this.requestQueue.set(cacheKey, requestPromise);
    
    return requestPromise;
  }

  // 🔥 OPTIMIZATION 4: Parallel Requests with Promise.all
  async getSubmissionsOptimized(params?: any): Promise<any> {
    console.log('🚀 Fetching submissions with optimizations...');
    
    // Parallel requests for related data
    const [submissions, stats] = await Promise.all([
      this.makeRequest('GET', '/sop-submissions', null, { params }, 30), // Cache for 30 seconds
      this.makeRequest('GET', '/dashboard/stats', null, {}, 60) // Cache for 60 seconds
    ]);
    
    return { submissions, stats };
  }

  // 🔥 OPTIMIZATION 5: Prefetch Common Data
  async prefetchCommonData(): Promise<void> {
    console.log('🔥 Prefetching common data...');
    
    // Prefetch data that's likely to be needed
    const prefetchPromises = [
      this.makeRequest('GET', '/sop-submissions', null, { params: { limit: 10 } }, 30),
      this.makeRequest('GET', '/users', null, {}, 300), // Cache users for 5 minutes
      this.makeRequest('GET', '/sop-templates', null, {}, 600), // Cache templates for 10 minutes
    ];
    
    try {
      await Promise.allSettled(prefetchPromises);
      console.log('✅ Prefetch completed');
    } catch (error) {
      console.warn('⚠️ Prefetch partially failed:', error);
    }
  }

  // 🔥 OPTIMIZATION 6: Cache Management
  clearCache(): void {
    this.cache.clear();
    console.log('🗑️ API cache cleared');
  }

  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }

  // Standard API methods with optimizations
  async get<T>(url: string, config?: AxiosRequestConfig, cacheTTL: number = 30): Promise<T> {
    return this.makeRequest('GET', url, null, config, cacheTTL);
  }

  async post<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    // Clear related cache entries on POST
    this.clearRelatedCache(url);
    return this.makeRequest('POST', url, data, config);
  }

  async put<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    // Clear related cache entries on PUT
    this.clearRelatedCache(url);
    return this.makeRequest('PUT', url, data, config);
  }

  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    // Clear related cache entries on DELETE
    this.clearRelatedCache(url);
    return this.makeRequest('DELETE', url, null, config);
  }

  private clearRelatedCache(url: string): void {
    // Clear cache entries related to the modified resource
    const keysToDelete = Array.from(this.cache.keys()).filter(key => 
      key.includes(url.split('/')[1]) // Clear cache for the same resource type
    );
    
    keysToDelete.forEach(key => this.cache.delete(key));
    
    if (keysToDelete.length > 0) {
      console.log(`🗑️ Cleared ${keysToDelete.length} related cache entries`);
    }
  }
}

// Export singleton instance
export const optimizedAPI = new OptimizedAPIService();
export default optimizedAPI;
