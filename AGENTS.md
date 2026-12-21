<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

- Apple Wallet passes are self-signed in `src/lib/apple-pass-signer.server.ts` from the owner's Pass Type ID credentials; WalletWallet is only the fallback until those credentials are configured, because BusCyL Wallet must control its pass design and signing identity.
