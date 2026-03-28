import { useState, useCallback, useEffect } from "react";
import { usePlaidLink } from "react-plaid-link";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Landmark, Loader2 } from "lucide-react";

export default function ConnectBankButton({ onConnected }) {
  const [linkToken, setLinkToken] = useState(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    api.post("/plaid/create-link-token", {})
      .then((data) => setLinkToken(data.link_token))
      .catch(() => {});
  }, []);

  const onSuccess = useCallback(async (public_token, metadata) => {
    await api.post("/plaid/exchange-token", {
      public_token,
      institution_name: metadata?.institution?.name || null,
    });
    setSyncing(true);
    await api.post("/plaid/sync", {});
    setSyncing(false);
    onConnected?.();
  }, [onConnected]);

  const { open, ready } = usePlaidLink({ token: linkToken, onSuccess });

  if (syncing) {
    return (
      <Button size="sm" variant="outline" disabled>
        <Loader2 className="w-4 h-4 animate-spin mr-2" />
        Syncing...
      </Button>
    );
  }

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={() => open()}
      disabled={!ready || !linkToken}
      className="gap-2 font-heading font-semibold"
    >
      <Landmark className="w-4 h-4" />
      Connect Bank
    </Button>
  );
}
