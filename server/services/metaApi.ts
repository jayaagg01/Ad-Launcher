const META_GRAPH_API_VERSION = 'v21.0';
const META_GRAPH_API_BASE = `https://graph.facebook.com/${META_GRAPH_API_VERSION}`;

export interface MetaAdAccount {
  id: string;
  name: string;
  account_id: string;
  currency?: string;
}

export interface MetaCampaignData {
  name: string;
  objective: string;
  status: string;
  special_ad_categories: string[];
  is_adset_budget_sharing_enabled?: boolean;
}

export interface MetaAdSetData {
  name: string;
  campaign_id: string;
  daily_budget: number;
  billing_event: string;
  optimization_goal: string;
  targeting: Record<string, any>;
  status: string;
}

export interface MetaAdData {
  name: string;
  adset_id: string;
  creative: {
    title?: string;
    body?: string;
    image_url?: string;
    object_story_spec?: Record<string, any>;
  };
  status: string;
}

export class MetaApiService {
  private accessToken: string;
  private adAccountId: string;

  constructor(accessToken: string, adAccountId: string) {
    this.accessToken = accessToken;
    this.adAccountId = adAccountId;
  }

  private async fetch<T>(endpoint: string, options: RequestInit = {}, data?: Record<string, any>): Promise<T> {
    const url = new URL(`${META_GRAPH_API_BASE}${endpoint}`);
    url.searchParams.append('access_token', this.accessToken);

    let fetchOptions: RequestInit = { ...options };

    // Meta's Marketing API uses form-urlencoded for POST requests
    if (data && options.method === 'POST') {
      const formData = new URLSearchParams();
      for (const [key, value] of Object.entries(data)) {
        if (value !== undefined && value !== null) {
          if (typeof value === 'object') {
            formData.append(key, JSON.stringify(value));
          } else {
            formData.append(key, String(value));
          }
        }
      }
      fetchOptions.body = formData.toString();
      fetchOptions.headers = {
        'Content-Type': 'application/x-www-form-urlencoded',
        ...options.headers,
      };
    }

    console.log('Meta API Request:', url.pathname, fetchOptions.method, data);
    const response = await fetch(url.toString(), fetchOptions);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Meta API Error Response:', JSON.stringify(errorData, null, 2));
      // Include user-friendly error message from Meta if available
      const userMsg = errorData?.error?.error_user_msg;
      const errorTitle = errorData?.error?.error_user_title;
      const mainMsg = errorData?.error?.message || response.statusText;
      const fullMessage = userMsg ? `${errorTitle || mainMsg}: ${userMsg}` : `Meta API Error: ${response.status} - ${mainMsg}`;
      throw new Error(fullMessage);
    }

    return response.json();
  }

  static async getAdAccounts(accessToken: string): Promise<MetaAdAccount[]> {
    const url = new URL(`${META_GRAPH_API_BASE}/me/adaccounts`);
    url.searchParams.append('access_token', accessToken);
    url.searchParams.append('fields', 'id,name,account_id,currency');

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        `Meta API Error: ${response.status} - ${errorData?.error?.message || response.statusText}`
      );
    }

    const data = await response.json();
    return data.data || [];
  }

  static async exchangeCodeForToken(code: string, redirectUri: string): Promise<{ access_token: string; token_type: string; expires_in?: number }> {
    const appId = process.env.META_APP_ID;
    const appSecret = process.env.META_APP_SECRET;

    if (!appId || !appSecret) {
      throw new Error('META_APP_ID and META_APP_SECRET must be configured');
    }

    const url = new URL(`${META_GRAPH_API_BASE}/oauth/access_token`);
    url.searchParams.append('client_id', appId);
    url.searchParams.append('client_secret', appSecret);
    url.searchParams.append('redirect_uri', redirectUri);
    url.searchParams.append('code', code);

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        `Meta OAuth Error: ${response.status} - ${errorData?.error?.message || response.statusText}`
      );
    }

    return response.json();
  }

  static async getLongLivedToken(shortLivedToken: string): Promise<{ access_token: string; token_type: string; expires_in?: number }> {
    const appId = process.env.META_APP_ID;
    const appSecret = process.env.META_APP_SECRET;

    if (!appId || !appSecret) {
      throw new Error('META_APP_ID and META_APP_SECRET must be configured');
    }

    const url = new URL(`${META_GRAPH_API_BASE}/oauth/access_token`);
    url.searchParams.append('grant_type', 'fb_exchange_token');
    url.searchParams.append('client_id', appId);
    url.searchParams.append('client_secret', appSecret);
    url.searchParams.append('fb_exchange_token', shortLivedToken);

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        `Meta OAuth Error: ${response.status} - ${errorData?.error?.message || response.statusText}`
      );
    }

    return response.json();
  }

  static async getUserInfo(accessToken: string): Promise<{ id: string; name: string }> {
    const url = new URL(`${META_GRAPH_API_BASE}/me`);
    url.searchParams.append('access_token', accessToken);
    url.searchParams.append('fields', 'id,name');

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        `Meta API Error: ${response.status} - ${errorData?.error?.message || response.statusText}`
      );
    }

    return response.json();
  }

  async createCampaign(data: MetaCampaignData): Promise<{ id: string }> {
    return this.fetch(`/${this.adAccountId}/campaigns`, {
      method: 'POST',
    }, data);
  }

  async updateCampaign(campaignId: string, data: Partial<MetaCampaignData>): Promise<{ success: boolean }> {
    return this.fetch(`/${campaignId}`, {
      method: 'POST',
    }, data);
  }

  async deleteCampaign(campaignId: string): Promise<{ success: boolean }> {
    return this.fetch(`/${campaignId}`, {
      method: 'DELETE',
    });
  }

  async createAdSet(data: MetaAdSetData): Promise<{ id: string }> {
    return this.fetch(`/${this.adAccountId}/adsets`, {
      method: 'POST',
    }, data);
  }

  async updateAdSet(adSetId: string, data: Partial<MetaAdSetData>): Promise<{ success: boolean }> {
    return this.fetch(`/${adSetId}`, {
      method: 'POST',
    }, data);
  }

  async deleteAdSet(adSetId: string): Promise<{ success: boolean }> {
    return this.fetch(`/${adSetId}`, {
      method: 'DELETE',
    });
  }

  async createAd(data: MetaAdData): Promise<{ id: string }> {
    return this.fetch(`/${this.adAccountId}/ads`, {
      method: 'POST',
    }, data);
  }

  async updateAd(adId: string, data: Partial<MetaAdData>): Promise<{ success: boolean }> {
    return this.fetch(`/${adId}`, {
      method: 'POST',
    }, data);
  }

  async deleteAd(adId: string): Promise<{ success: boolean }> {
    return this.fetch(`/${adId}`, {
      method: 'DELETE',
    });
  }
}

export function mapObjectiveToMeta(objective: string): string {
  const mapping: Record<string, string> = {
    'OUTCOME_SALES': 'OUTCOME_SALES',
    'OUTCOME_TRAFFIC': 'OUTCOME_TRAFFIC',
    'OUTCOME_ENGAGEMENT': 'OUTCOME_ENGAGEMENT',
    'OUTCOME_LEADS': 'OUTCOME_LEADS',
    'OUTCOME_APP_PROMOTION': 'OUTCOME_APP_PROMOTION',
    'OUTCOME_AWARENESS': 'OUTCOME_AWARENESS',
  };
  return mapping[objective] || 'OUTCOME_TRAFFIC';
}

export function mapStatusToMeta(status: string): string {
  const mapping: Record<string, string> = {
    'ACTIVE': 'ACTIVE',
    'PAUSED': 'PAUSED',
    'ARCHIVED': 'DELETED',
  };
  return mapping[status] || 'PAUSED';
}
