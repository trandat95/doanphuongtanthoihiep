export interface NhostConfigInfo {
  configured: boolean;
  subdomain: string;
  region: string;
  graphqlUrl: string;
}

export function getNhostConfig(): NhostConfigInfo {
  const subdomain = process.env.NEXT_PUBLIC_NHOST_SUBDOMAIN || 'jutiuqfuxceqwbatnjyy';
  const region = process.env.NEXT_PUBLIC_NHOST_REGION || 'ap-southeast-1';
  const graphqlUrl =
    process.env.NHOST_GRAPHQL_URL ||
    (subdomain && region ? `https://${subdomain}.graphql.${region}.nhost.run/v1` : '');
  const adminSecret = process.env.NHOST_ADMIN_SECRET || '';

  return {
    configured: Boolean(graphqlUrl && adminSecret),
    subdomain,
    region,
    graphqlUrl,
  };
}

export async function nhostGraphql<T>(
  query: string,
  variables?: Record<string, unknown>
): Promise<T> {
  const { configured, graphqlUrl } = getNhostConfig();
  const adminSecret = process.env.NHOST_ADMIN_SECRET || '';

  if (!configured || !adminSecret) {
    throw new Error('Nhost server environment variables are not configured');
  }

  const res = await fetch(graphqlUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-hasura-admin-secret': adminSecret,
    },
    body: JSON.stringify({ query, variables }),
    cache: 'no-store',
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Nhost GraphQL HTTP ${res.status}: ${text.slice(0, 300)}`);
  }

  const json = (await res.json()) as {
    data?: T;
    errors?: Array<{ message: string }>;
  };

  if (json.errors && json.errors.length > 0) {
    throw new Error(json.errors.map((e) => e.message).join('; '));
  }

  if (!json.data) {
    throw new Error('Nhost GraphQL returned empty data');
  }

  return json.data;
}
