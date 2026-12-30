// Nederlands voor Atomic CRM. In ons CRM heet een contact een cliënt, een bedrijf een instantie
// en een deal een actie: dezelfde woorden als op /hulpverleners/.
import { mergeTranslations } from "ra-core";
import polyglotI18nProvider from "ra-i18n-polyglot";
import englishMessages from "ra-language-english";
import { raSupabaseEnglishMessages } from "ra-supabase-language-english";
import { englishCrmMessages, type CrmMessages } from "@/components/atomic-crm/providers/commons/englishCrmMessages";

const basis = {
  ra: {
    action: {
      add_filter: "Filter toevoegen", add: "Toevoegen", back: "Terug", bulk_actions: "1 gekozen |||| %{smart_count} gekozen", cancel: "Annuleren",
      clear_array_input: "Lijst leegmaken", clear_input_value: "Leegmaken", clone: "Kopiëren", confirm: "Bevestigen", create: "Toevoegen", create_item: "%{item} toevoegen",
      delete: "Verwijderen", edit: "Aanpassen", export: "Exporteren", list: "Lijst", refresh: "Vernieuwen", remove_filter: "Dit filter weghalen", remove_all_filters: "Alle filters weghalen",
      remove: "Weghalen", reset: "Opnieuw", save: "Opslaan", search: "Zoeken", search_columns: "Kolommen zoeken", select_all: "Alles kiezen", select_all_button: "Alles kiezen", select_row: "Deze rij kiezen",
      show: "Bekijken", sort: "Sorteren", undo: "Ongedaan maken", unselect: "Niet meer kiezen", expand: "Openklappen", close: "Sluiten", open_menu: "Menu openen", close_menu: "Menu sluiten",
      update: "Bijwerken", move_up: "Omhoog", move_down: "Omlaag", open: "Openen", toggle_theme: "Licht of donker", select_columns: "Kolommen", update_application: "Opnieuw laden",
    },
    boolean: { true: "Ja", false: "Nee", null: " " },
    page: {
      create: "%{name} toevoegen", dashboard: "Overzicht", edit: "%{name} %{recordRepresentation}", error: "Er ging iets mis", list: "%{name}", loading: "Bezig met laden", not_found: "Niet gevonden",
      show: "%{name} %{recordRepresentation}", empty: "Nog geen %{name}.", invite: "Wil je er een toevoegen?", access_denied: "Geen toegang", authentication_error: "Inloggen lukt niet",
    },
    input: {
      file: { upload_several: "Sleep bestanden hierheen, of klik om te kiezen.", upload_single: "Sleep een bestand hierheen, of klik om te kiezen." },
      image: { upload_several: "Sleep afbeeldingen hierheen, of klik om te kiezen.", upload_single: "Sleep een afbeelding hierheen, of klik om te kiezen." },
      references: { all_missing: "De gekoppelde gegevens zijn niet gevonden.", many_missing: "Minstens één gekoppeld gegeven bestaat niet meer.", single_missing: "Het gekoppelde gegeven bestaat niet meer." },
      password: { toggle_visible: "Wachtwoord verbergen", toggle_hidden: "Wachtwoord tonen" },
    },
    message: {
      about: "Over", access_denied: "Je hebt geen toegang tot deze pagina.", are_you_sure: "Weet je het zeker?", authentication_error: "We konden je gegevens niet controleren. Probeer het later nog eens.",
      auth_error: "We konden je inlog niet controleren.", bulk_delete_content: "Weet je zeker dat je dit wilt verwijderen? |||| Weet je zeker dat je deze %{smart_count} wilt verwijderen?",
      bulk_delete_title: "%{name} verwijderen |||| %{smart_count} %{name} verwijderen", bulk_update_content: "Weet je zeker dat je dit wilt bijwerken? |||| Weet je zeker dat je deze %{smart_count} wilt bijwerken?",
      bulk_update_title: "%{name} bijwerken |||| %{smart_count} %{name} bijwerken", clear_array_input: "Weet je zeker dat je de hele lijst wilt leegmaken?", delete_content: "Weet je zeker dat je dit wilt verwijderen?",
      delete_title: "%{name} %{recordRepresentation} verwijderen", details: "Details", error: "Er ging iets mis. Probeer het nog eens.", invalid_form: "Er is nog iets niet goed ingevuld.", loading: "Even geduld", no: "Nee",
      not_found: "Deze pagina bestaat niet. Klopt het adres?", select_all_limit_reached: "Er zijn er te veel om alles te kiezen. Alleen de eerste %{max} zijn gekozen.",
      unsaved_changes: "Je wijzigingen zijn nog niet opgeslagen. Wil je toch weggaan?", yes: "Ja", placeholder_data_warning: "Geen verbinding: vernieuwen lukte niet.",
    },
    navigation: {
      clear_filters: "Filters weghalen", no_filtered_results: "Niets gevonden met deze filters.", no_results: "Niets gevonden", no_more_results: "Pagina %{page} bestaat niet. Ga terug naar de vorige.",
      page_out_of_boundaries: "Pagina %{page} bestaat niet", page_out_from_end: "Dit is de laatste pagina", page_out_from_begin: "Dit is de eerste pagina", page_range_info: "%{offsetBegin}-%{offsetEnd} van %{total}",
      partial_page_range_info: "%{offsetBegin}-%{offsetEnd} van meer dan %{offsetEnd}", current_page: "Pagina %{page}", page: "Naar pagina %{page}", first: "Naar de eerste pagina", last: "Naar de laatste pagina",
      next: "Naar de volgende pagina", previous: "Naar de vorige pagina", page_rows_per_page: "Per pagina:", skip_nav: "Naar de inhoud",
    },
    sort: { sort_by: "Sorteren op %{field_lower_first} %{order}", ASC: "oplopend", DESC: "aflopend" },
    auth: { auth_check_error: "Log eerst in.", user_menu: "Mijn account", username: "Gebruikersnaam", password: "Wachtwoord", email: "E-mail", sign_in: "Inloggen", sign_in_error: "Inloggen lukt niet. Kloppen je gegevens?", logout: "Uitloggen" },
    notification: {
      updated: "Opgeslagen |||| %{smart_count} opgeslagen", created: "Toegevoegd", deleted: "Verwijderd |||| %{smart_count} verwijderd", bad_item: "Dit klopt niet", item_doesnt_exist: "Dit bestaat niet meer",
      http_error: "Geen verbinding met de server", data_provider_error: "Er ging iets mis bij het ophalen.", i18n_error: "De taal kan niet worden geladen.", canceled: "Geannuleerd", logged_out: "Je bent uitgelogd. Log opnieuw in.",
      not_authorized: "Je hebt hier geen toegang toe.", application_update_available: "Er is een nieuwe versie.", offline: "Geen verbinding.",
    },
    validation: {
      required: "Vul dit in", minLength: "Minstens %{min} tekens", maxLength: "Hoogstens %{max} tekens", minValue: "Minstens %{min}", maxValue: "Hoogstens %{max}", number: "Vul een getal in",
      email: "Vul een geldig e-mailadres in", oneOf: "Kies een van: %{options}", regex: "Dit heeft niet de goede vorm", unique: "Dit bestaat al",
    },
    saved_queries: {
      label: "Bewaarde filters", query_name: "Naam", new_label: "Dit filter bewaren...", new_dialog_title: "Filter bewaren als", remove_label: "Bewaard filter verwijderen", remove_label_with_name: "Filter \"%{name}\" verwijderen",
      remove_dialog_title: "Bewaard filter verwijderen?", remove_message: "Weet je zeker dat je dit filter wilt verwijderen?", help: "Filter de lijst en bewaar het filter voor later",
    },
  },
  "ra-supabase": {
    auth: {
      email: "E-mail", confirm_password: "Wachtwoord nog een keer", sign_in_with: "Inloggen met %{provider}", forgot_password: "Wachtwoord vergeten?", reset_password: "Nieuw wachtwoord",
      password_reset: "Kijk in je mail voor een nieuw wachtwoord.", missing_tokens: "De link werkt niet meer.", back_to_login: "Terug naar inloggen",
    },
    reset_password: { forgot_password: "Wachtwoord vergeten?", forgot_password_details: "Vul je e-mailadres in." },
    set_password: { new_password: "Kies je wachtwoord" },
    validation: { password_mismatch: "De wachtwoorden zijn niet gelijk" },
    oauth: { authorize: "Toegang geven", authorize_details: "Dit programma wil bij je account.", access_scope: "Het kan dan je gegevens lezen en wijzigen.", approved: "Toegang gegeven", close_tab: "Je kunt dit tabblad sluiten.", no_request: "Er is geen aanvraag" },
  },
};

const crm: CrmMessages = {
  resources: {
    companies: {
      name: "Instantie |||| Instanties", forcedCaseName: "Instantie",
      fields: {
        name: "Naam", website: "Website", linkedin_url: "LinkedIn", phone_number: "Telefoon", created_at: "Toegevoegd op", nb_contacts: "Aantal cliënten", revenue: "Kenmerk", sector: "Soort", size: "Grootte",
        tax_identifier: "Kenmerk", address: "Adres", city: "Plaats", zipcode: "Postcode", state_abbr: "Provincie", country: "Land", description: "Omschrijving", context_links: "Handige links", sales_id: "Medewerker",
      },
      empty: { description: "Je hebt nog geen instanties toegevoegd.", title: "Nog geen instanties" }, import: { title: "Instanties importeren" },
      field_categories: { contact: "Contactgegevens", additional_info: "Meer gegevens", address: "Adres", context: "Achtergrond" },
      action: { create: "Instantie toevoegen", edit: "Instantie aanpassen", new: "Nieuwe instantie", show: "Instantie bekijken" },
      added_on: "Toegevoegd op %{date}", followed_by: "Medewerker: %{name}", followed_by_you: "Medewerker: jij", no_contacts: "Geen cliënten",
      nb_contacts: "%{smart_count} cliënt |||| %{smart_count} cliënten", nb_deals: "%{smart_count} actie |||| %{smart_count} acties",
      sizes: { one_employee: "1 medewerker", two_to_nine_employees: "2-9 medewerkers", ten_to_forty_nine_employees: "10-49 medewerkers", fifty_to_two_hundred_forty_nine_employees: "50-249 medewerkers", two_hundred_fifty_or_more_employees: "250 of meer medewerkers" },
      autocomplete: { create_error: "De instantie kon niet worden toegevoegd", create_item: "%{item} toevoegen", create_label: "Typ een naam om een instantie toe te voegen" },
    },
    contacts: {
      name: "Cliënt |||| Cliënten", forcedCaseName: "Cliënt",
      field_categories: { background_info: "Achtergrond", identity: "Naam", misc: "Overig", personal_info: "Contactgegevens", position: "Dossier" },
      fields: {
        first_name: "Voornaam", last_name: "Achternaam", last_seen: "Laatst bijgewerkt", title: "Dossiernummer", company_id: "Gemeente", email_jsonb: "E-mailadressen", email: "E-mail", phone_jsonb: "Telefoonnummers",
        phone_number: "Telefoon", linkedin_url: "LinkedIn", background: "Achtergrond (kort en alleen wat nodig is)", has_newsletter: "Nieuwsbrief", sales_id: "Medewerker",
      },
      action: { add: "Cliënt toevoegen", add_first: "Voeg je eerste cliënt toe", create: "Cliënt toevoegen", edit: "Cliënt aanpassen", export_vcard: "Exporteren als contactkaart", new: "Nieuwe cliënt", show: "Cliënt bekijken" },
      autocomplete: { create_item: "%{item} toevoegen", create_label: "Typ een naam om een cliënt toe te voegen" },
      background: { last_activity_on: "Laatst bijgewerkt op %{date}", added_on: "Toegevoegd op %{date}", followed_by: "Medewerker: %{name}", followed_by_you: "Medewerker: jij", status_none: "Geen" },
      position_at: "Dossier %{title},", position_at_company: "Dossier %{title}, %{company}",
      empty: { description: "Je hebt nog geen cliënten toegevoegd.", title: "Nog geen cliënten" }, import: { title: "Cliënten importeren" },
      inputs: { genders: { male: "Hij", female: "Zij", nonbinary: "Die" }, personal_info_types: { work: "Werk", home: "Thuis", other: "Anders" } },
      list: { error_loading: "De cliënten konden niet worden geladen" }, show: { error_loading: "De cliënt kon niet worden geladen" },
      bulk_tag: {
        action: "Label", back: "Terug naar labels", create_description: "Maak een nieuw label en geef het aan de gekozen cliënten.", description: "Kies een label of maak een nieuw label voor de gekozen cliënten.",
        empty: "Er zijn nog geen labels.", error: "Het label kon niet worden toegevoegd", removed: "Label weggehaald bij %{smart_count} cliënt |||| Label weggehaald bij %{smart_count} cliënten",
        success: "Label toegevoegd bij %{smart_count} cliënt |||| Label toegevoegd bij %{smart_count} cliënten", title: "Label toevoegen",
      },
      merge: {
        action: "Samenvoegen met een andere cliënt", confirm: "Samenvoegen", current_contact: "Deze cliënt (wordt verwijderd)", description: "Staat iemand er twee keer in? Voeg ze samen.", error: "Samenvoegen lukte niet", merging: "Bezig...",
        no_additional_data: "Er is niets extra's om samen te voegen", select_target: "Kies met wie je wilt samenvoegen", success: "Samengevoegd", target_contact: "Deze cliënt blijft bestaan", title: "Cliënten samenvoegen",
        warning_description: "Alle gegevens gaan naar de tweede cliënt. Dit kun je niet terugdraaien.", warning_title: "Let op", what_will_be_merged: "Dit gaat mee:",
      },
      filters: { before_last_month: "Langer dan een maand geleden", before_this_month: "Vóór deze maand", before_this_week: "Vóór deze week", managed_by_me: "Mijn cliënten", search: "Zoek op naam of dossier", this_week: "Deze week", today: "Vandaag", tags: "Labels", tasks: "Taken" },
      hot: { empty_change_status: "Zet bij een cliënt de status op 'Actie nodig'.", empty_hint: "Cliënten met de status 'Actie nodig' staan hier.", title: "Actie nodig" },
    },
    deals: {
      name: "Actie |||| Acties",
      fields: { name: "Wat moet er gebeuren?", description: "Toelichting", company_id: "Instantie", contact_ids: "Cliënt", categories: "Soort", amount: "Bedrag per jaar", expected_closing_date: "Klaar vóór", stage: "Stap" },
      action: { back_to_deal: "Terug naar de actie", create: "Actie toevoegen", new: "Nieuwe actie" }, field_categories: { misc: "Overig" }, filters: { only_mine: "Alleen mijn acties" },
      archived: { action: "Archiveren", error: "Archiveren lukte niet", list_title: "Archief", success: "Gearchiveerd", title: "Gearchiveerde actie", view: "Archief bekijken" }, inputs: { linked_to: "Hoort bij" },
      unarchived: { action: "Terugzetten op het bord", error: "Terugzetten lukte niet", success: "Teruggezet" }, updated: "Actie opgeslagen",
      empty: { before_create: "voordat je een actie toevoegt.", description: "Er zijn nog geen acties.", title: "Nog geen acties" }, import: { title: "Acties importeren" }, invalid_date: "Deze datum klopt niet", no_closing_date: "Geen einddatum",
    },
    notes: {
      name: "Notitie |||| Notities", forcedCaseName: "Notitie", fields: { status: "Status", date: "Datum", attachments: "Bijlagen", contact_id: "Cliënt", deal_id: "Actie" },
      action: { add: "Notitie toevoegen", add_first: "Schrijf je eerste notitie", delete: "Notitie verwijderen", edit: "Notitie aanpassen", update: "Notitie opslaan", add_this: "Notitie toevoegen" },
      sheet: { create: "Notitie toevoegen", create_for: "Notitie voor %{name}", edit: "Notitie aanpassen", edit_for: "Notitie voor %{name} aanpassen" }, deleted: "Notitie verwijderd", empty: "Nog geen notities",
      author_added: "%{name} schreef een notitie", you_added: "Je schreef een notitie", me: "Ik", list: { error_loading: "De notities konden niet worden geladen" }, note_for_contact: "Notitie voor %{name}",
      stepper: { hint: "Ga naar een cliënt en schrijf een notitie" }, added: "Notitie toegevoegd", inputs: { add_note: "Schrijf een notitie", options_hint: "(bijlage, status of datum)", show_options: "Meer opties" },
      actions: { attach_document: "Bijlage toevoegen" }, validation: { note_or_attachment_required: "Schrijf iets of voeg een bijlage toe" },
    },
    sales: {
      name: "Collega |||| Collega's", fields: { first_name: "Voornaam", last_name: "Achternaam", email: "E-mail", secondary_email: "Tweede e-mail", secondary_emails: "Andere e-mailadressen", administrator: "Beheerder", disabled: "Geen toegang meer" },
      create: { error: "De collega kon niet worden toegevoegd.", success: "Toegevoegd. Je collega krijgt een mail om een wachtwoord te kiezen.", title: "Collega toevoegen" },
      edit: { error: "Er ging iets mis. Probeer het nog eens.", record_not_found: "Niet gevonden", success: "Opgeslagen", title: "%{name} aanpassen" }, action: { new: "Collega toevoegen" },
    },
    tasks: {
      name: "Taak |||| Taken", forcedCaseName: "Taak", fields: { text: "Wat moet je doen?", due_date: "Wanneer", type: "Soort", contact_id: "Cliënt", due_short: "op" }, action: { add: "Taak toevoegen", create: "Taak toevoegen", edit: "Taak aanpassen" },
      actions: { postpone_next_week: "Naar volgende week", postpone_tomorrow: "Naar morgen", title: "Meer" }, added: "Taak toegevoegd", deleted: "Taak verwijderd", dialog: { create: "Taak toevoegen", create_for: "Taak voor %{name}" },
      sheet: { edit: "Taak aanpassen", edit_for: "Taak voor %{name} aanpassen" }, empty: "Nog geen taken", empty_list_hint: "Taken bij je cliënten staan hier.",
      filters: { later: "Later", overdue: "Te laat", this_week: "Deze week", today: "Vandaag", tomorrow: "Morgen", with_pending: "Met open taken" }, regarding_contact: "(%{name})", updated: "Taak opgeslagen",
    },
    tags: { name: "Label |||| Labels", action: { add: "Label toevoegen", create: "Nieuw label" }, dialog: { color: "Kleur", create_title: "Nieuw label", edit_title: "Label aanpassen", name_label: "Naam", name_placeholder: "Naam van het label" }, empty: "Nog geen labels." },
  },
  crm: {
    action: { reset_password: "Nieuw wachtwoord" },
    auth: {
      first_name: "Voornaam", last_name: "Achternaam", confirm_password: "Wachtwoord nog een keer", confirmation_required: "Klik op de link in de mail die we net stuurden.", recovery_email_sent: "Ben je bij ons bekend? Dan krijg je zo een mail.",
      sign_in_failed: "Inloggen lukt niet.", sign_in_google_workspace: "Inloggen met Google", signup: { create_account: "Account maken", create_first_user: "Maak het eerste account.", creating: "Bezig...", initial_user_created: "Account gemaakt" }, welcome_title: "Welkom",
    },
    common: {
      account_manager: "Medewerker", activity: "Wat er gebeurde", added: "toegevoegd", details: "Gegevens", last_activity_with_date: "bijgewerkt %{date}", load_more: "Meer laden", misc: "Overig", past: "Voorbij", read_more: "Lees meer", retry: "Opnieuw",
      show_less: "Minder", copied: "Gekopieerd", copy: "Kopiëren", loading: "Bezig met laden...", me: "Ik", task_count: "%{smart_count} taak |||| %{smart_count} taken",
    },
    changelog: { title: "Wat is er nieuw?" },
    activity: {
      added_company: "%{name} voegde toe:", you_added_company: "Je voegde toe:", added_contact: "%{name} voegde toe:", you_added_contact: "Je voegde toe:", added_note: "%{name} schreef een notitie over", you_added_note: "Je schreef een notitie over",
      added_note_about_deal: "%{name} schreef een notitie bij", you_added_note_about_deal: "Je schreef een notitie bij", added_deal: "%{name} voegde een actie toe:", you_added_deal: "Je voegde een actie toe:", at_company: "in", to: "bij", load_more: "Meer laden",
    },
    dashboard: {
      deals_chart: "Toeslagen per maand", deals_pipeline: "Openstaande acties", latest_activity: "Wat er gebeurde", latest_activity_error: "Dit kon niet worden geladen", latest_notes: "Mijn laatste notities", latest_notes_added_ago: "%{timeAgo}",
      stepper: { install: "CRM klaarzetten", progress: "%{step} van 3 klaar", whats_next: "Wat nu?" }, upcoming_tasks: "Mijn taken",
    },
    data_import: {
      button: "Importeren (CSV)", complete: "Klaar. %{importCount} toegevoegd, %{errorCount} niet gelukt", csv_file: "CSV-bestand", error: "Dit bestand kunnen we niet lezen. Is het een CSV-bestand?", in_progress: "Bezig met importeren…",
      progress: "%{importCount} van %{rowCount} toegevoegd, %{errorCount} niet gelukt.", remaining_time: "Nog ongeveer:", resource: "Soort", sample_download: "Voorbeeld downloaden", sample_hint: "Gebruik dit voorbeeld als basis",
      start: "Importeren", stop: "Stoppen", stopped: "Gestopt. %{importCount} toegevoegd, %{errorCount} niet gelukt", title: "Gegevens importeren",
    },
    header: { import_data: "Importeren (JSON)" },
    search: {
      title: "Zoeken", placeholder: "Zoek een cliënt, instantie, actie, taak of notitie", hint: "Typ minstens %{min} letters", recent_contacts: "Laatst bekeken", empty: "Niets gevonden", error: "Zoeken lukt nu niet. Probeer het nog eens.", untitled_result: "(zonder titel)", show_more: "Meer",
      groups: { contacts: "Cliënten", companies: "Instanties", deals: "Acties", tasks: "Taken", contact_notes: "Notities bij cliënten", deal_notes: "Notities bij acties" },
    },
    image_editor: { change: "Wijzigen", drop_hint: "Sleep een bestand hierheen, of klik om te kiezen.", title: "Afbeelding kiezen", update_image: "Opslaan" },
    import: {
      action: { download_error_report: "Fouten downloaden", import: "Importeren", import_another: "Nog een bestand" }, error: { unable: "Dit bestand kunnen we niet lezen." },
      idle: { description_1: "Je kunt cliënten, instanties, notities en taken importeren.", description_2: "Gebruik een JSON-bestand zoals in dit voorbeeld:" },
      status: { all_success: "Alles is toegevoegd.", complete: "Klaar.", failed: "Niet gelukt", imported: "Toegevoegd", in_progress: "Bezig. Laat deze pagina open.", some_failed: "Niet alles is toegevoegd.", table_caption: "Resultaat" }, title: "Importeren (JSON)",
    },
    settings: {
      about: "Over", companies: { sectors: "Soorten instanties" }, dark_mode_logo: "Logo (donker)", deals: { categories: "Soorten acties", currency: "Munt", pipeline_help: "Welke stappen tellen als afgerond?", pipeline_statuses: "Afgeronde stappen", stages: "Stappen" },
      light_mode_logo: "Logo (licht)", notes: { statuses: "Statussen" }, reset_defaults: "Terug naar het begin", save_error: "Opslaan lukte niet", saved: "Opgeslagen", saving: "Bezig...", tasks: { types: "Soorten taken" }, preferences: "Voorkeuren", title: "Instellingen",
      app_title: "Naam", sections: { branding: "Uiterlijk" },
      validation: { duplicate: "Dubbel bij %{display_name}: %{items}", in_use: "Dit wordt nog gebruikt bij %{display_name}: %{items}", validating: "Bezig…", entities: { categories: "soorten", stages: "stappen" } },
    },
    theme: { dark: "Donker", label: "Weergave", light: "Licht", system: "Zoals je apparaat" }, language: "Taal", navigation: { label: "Menu" },
    profile: {
      add_secondary_email: "E-mailadres toevoegen", email_taken: "%{email} is al in gebruik", no_secondary_emails: "Geen", secondary_email_invalid: "%{email} klopt niet", secondary_email_is_primary: "%{email} is al je eerste adres", secondary_email_taken: "%{email} is al in gebruik",
      too_many_secondary_emails: "Je kunt hoogstens 10 adressen toevoegen", secondary_emails_help: "Andere adressen waar je mee mailt.",
      inbound: { description: "Mail aan %{field} komt als notitie bij de cliënt.", title: "Mail ontvangen" }, mcp: { title: "Koppeling", description: "Adres voor een koppeling." }, password: { change: "Wachtwoord wijzigen" },
      password_reset_sent: "Kijk in je mail voor een nieuw wachtwoord", record_not_found: "Niet gevonden", title: "Mijn account", updated: "Opgeslagen", update_error: "Er ging iets mis. Probeer het nog eens",
    },
    validation: { invalid_url: "Vul een geldig adres in", invalid_linkedin_url: "Vul een adres van linkedin.com in" },
  },
};

export const catalogus = mergeTranslations(englishMessages, raSupabaseEnglishMessages, englishCrmMessages as never, basis as never, crm as never);
export const i18nProvider = polyglotI18nProvider(() => catalogus as never, "nl", [{ locale: "nl", name: "Nederlands" }], { allowMissing: true });
