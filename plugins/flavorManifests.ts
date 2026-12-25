// Per-flavor source-set manifests written into android/app/src/{dev,prod} by
// withAndroidFlavors during `expo prebuild`. The intent-filters are additive: the
// merger folds them into main's `.MainActivity`, so the fully-qualified name is
// required (flavor manifests cannot use relative names). Dev/prod must not share a
// scheme or a parallel install resolves `slovo-propovedi://` ambiguously.
//
// Dev is ALSO in the main manifest (withDevClientScheme): Expo CLI reads the
// dev-client launch scheme only from there. Prod strips it with the second filter
// below — the merger coalesces filters whose action/category/data sets are
// identical (tools: attrs ignored), so it folds into main's dev filter and the
// data-level `tools:node="remove"` fires inside the merged filter, removing the
// <data>. The leftover VIEW filter (action/category, no data) is inert: VIEW
// without <data> matches no URI. The `slovo-propovedi` filter is untouched.
export const DEV_FLAVOR_MANIFEST = `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <application>
    <activity android:name="ru.slovopropovedi.MainActivity">
      <intent-filter>
        <action android:name="android.intent.action.VIEW"/>
        <category android:name="android.intent.category.DEFAULT"/>
        <category android:name="android.intent.category.BROWSABLE"/>
        <data android:scheme="slovo-propovedi-dev"/>
      </intent-filter>
    </activity>
  </application>
</manifest>
`

// The TV flavor is a separate app (applicationId ru.slovopropovedi.tv), so it
// must not compete with prod for the verified https App Links, and the
// dev-client scheme belongs to dev. It keeps only the shared
// `slovo-propovedi://` scheme from the main manifest — a device with BOTH apps
// installed shows a disambiguation dialog for that scheme (documented quirk,
// see docs/debt.md).
export const TV_FLAVOR_MANIFEST = `<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">
  <application>
    <activity android:name="ru.slovopropovedi.MainActivity">
      <intent-filter>
        <action android:name="android.intent.action.VIEW"/>
        <category android:name="android.intent.category.DEFAULT"/>
        <category android:name="android.intent.category.BROWSABLE"/>
        <data android:scheme="slovo-propovedi-dev" tools:node="remove"/>
      </intent-filter>
    </activity>
  </application>
</manifest>
`

// The https App Links filter is prod-flavor only so prod is the sole verified
// handler (dev build excluded); see docs/features/deep-links.md.
export const buildProdFlavorManifest = (
  hostname: string,
) => `<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">
  <application>
    <activity android:name="ru.slovopropovedi.MainActivity">
      <intent-filter>
        <action android:name="android.intent.action.VIEW"/>
        <category android:name="android.intent.category.DEFAULT"/>
        <category android:name="android.intent.category.BROWSABLE"/>
        <data android:scheme="slovo-propovedi"/>
      </intent-filter>
      <intent-filter>
        <action android:name="android.intent.action.VIEW"/>
        <category android:name="android.intent.category.DEFAULT"/>
        <category android:name="android.intent.category.BROWSABLE"/>
        <data android:scheme="slovo-propovedi-dev" tools:node="remove"/>
      </intent-filter>
      <intent-filter android:autoVerify="true">
        <action android:name="android.intent.action.VIEW"/>
        <category android:name="android.intent.category.DEFAULT"/>
        <category android:name="android.intent.category.BROWSABLE"/>
        <data android:scheme="https" android:host="${hostname}" android:path="/listen"/>
        <data android:scheme="https" android:host="${hostname}" android:path="/listen/playlist"/>
        <data android:scheme="https" android:host="${hostname}" android:path="/listen/preacher-playlist"/>
      </intent-filter>
    </activity>
  </application>
</manifest>
`
