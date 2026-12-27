// https://stackoverflow.com/a/38241481/18031156
export function getOSMessage() {
  const { userAgent, platform: legacyPlatform } = navigator;
  const platform: string =
    (navigator as any).userAgentData?.platform || legacyPlatform;

  if (["macOS", "Macintosh", "MacIntel", "MacPPC", "Mac68K"].includes(platform))
    return "You're on MacOS ! Why ?";
  if (["Win32", "Win64", "Windows", "WinCE"].includes(platform))
    return "I see you 👀 windows user";
  if (/Linux/.test(platform) && !/Android/.test(userAgent))
    return "Hi fellow Linux User 🤗 !";
  return "";
}
