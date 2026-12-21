'use client';

import * as React from 'react';
import Link from 'next/link';
import { History, Pencil, Info } from 'lucide-react';
import { usePermission } from '@/hooks/usePermission';
import type { EmployeeProfile } from '@/lib/api/employees';
import type {
  DetailTabKey,
  ProfileCompletenessSummary,
} from '@/components/oms/employees/detail/types';
import { employeeFixLink } from '@/lib/employees/detail/overview-fields';
import { SectionCard } from './SectionCard';
import { FieldRow } from './FieldRow';
import { CollectionTable } from './CollectionTable';
import { MissingBanner } from './MissingBanner';
import { LockedSectionCard } from './LockedSectionCard';
import { SectionHistoryPanel } from './SectionHistoryPanel';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/utils';
import { EmployeeDocumentsSection } from '@/components/oms/employees/documents';
import { AvatarUploader } from '@/components/oms/employees/photo';

export interface RecordTabContentProps {
  tabKey: DetailTabKey;
  profile: EmployeeProfile;
  completeness: ProfileCompletenessSummary;
  employeeId: string;
  canonicalEmployeeId?: string;
  canEdit: boolean;
  asOfVersion?: string | null;
  hasVersions: boolean;
  onSelectVersion: (versionNo: number) => void;
  onOpenHistoryTab: () => void;
  initialOpenDocType?: string | null;
  onInitialOpenHandled?: () => void;
}

const TAB_TITLES: Partial<Record<DetailTabKey, string>> = {
  personal: 'Personal Information',
  career: 'Career & Records',
  family: 'Family & Sponsorship',
  documents: 'Documents',
  benefits: 'Benefits & Assets',
  assignment: 'Job & Assignment',
};

const TAB_PRIMARY_SECTIONS: Partial<Record<DetailTabKey, { id: string; label: string }[]>> = {
  personal: [
    { id: 'personal', label: 'Personal Info' },
    { id: 'contact', label: 'Contact Details' },
    { id: 'addresses', label: 'Addresses' },
    { id: 'emergency_contacts', label: 'Emergency Contacts' },
    { id: 'languages', label: 'Languages' },
  ],
  career: [
    { id: 'qualification', label: 'Qualifications' },
    { id: 'experience', label: 'Experience' },
    { id: 'skills', label: 'Skills' },
    { id: 'awards', label: 'Awards' },
    { id: 'disciplinary', label: 'Disciplinary' },
  ],
  family: [
    { id: 'family', label: 'Family Members' },
    { id: 'sponsorship', label: 'Sponsorship' },
    { id: 'religiousLeave', label: 'Religious Leave' },
  ],
  documents: [{ id: 'documents', label: 'Documents' }],
  benefits: [
    { id: 'benefits', label: 'Benefits' },
    { id: 'tenancy', label: 'Tenancy' },
  ],
  assignment: [
    { id: 'assignment', label: 'Assignment' },
    { id: 'approval', label: 'Approval Rights' },
  ],
};

export function RecordTabContent({
  tabKey,
  profile,
  completeness,
  employeeId,
  canonicalEmployeeId = employeeId,
  canEdit,
  asOfVersion,
  hasVersions,
  onSelectVersion,
  onOpenHistoryTab,
  initialOpenDocType,
  onInitialOpenHandled,
}: RecordTabContentProps) {
  const { can } = usePermission();

  // State for Section History Panel toggle
  const [isHistoryOpen, setIsHistoryOpen] = React.useState(false);

  // Available sections within this tab for history
  const sectionChoices = TAB_PRIMARY_SECTIONS[tabKey] || [];
  const [activeHistorySection, setActiveHistorySection] = React.useState(
    sectionChoices[0]?.id || (tabKey as string)
  );

  // Keep active section in sync when tab changes
  React.useEffect(() => {
    const choices = TAB_PRIMARY_SECTIONS[tabKey] || [];
    if (choices.length > 0) {
      setActiveHistorySection(choices[0].id);
    }
    // Close history drawer when changing tabs
    setIsHistoryOpen(false);
  }, [tabKey]);

  function sectionStatus(id: string) {
    const section = profile.sections?.find((item) => item.id === id);
    if (section?.restricted) return 'locked';
    if (section?.missing?.length || missingForTab.some(item => item.sectionKey === id)) return 'needs_attention';
    return section?.complete ? 'complete' : undefined;
  }

  // Sensitive permissions
  const canViewSensitive =
    can('EMPLOYEE_SENSITIVE_VIEW') || can('EMPLOYEE_DISCIPLINARY_VIEW');

  const isDisciplinaryRestricted =
    !canViewSensitive ||
    Boolean(profile.sections?.some((s) => s.id === 'disciplinary' && s.restricted));

  const isReligiousLeaveRestricted =
    !canViewSensitive ||
    Boolean(profile.sections?.some((s) => s.id === 'religiousLeave' && s.restricted));

  const tabProgress = completeness.tabs[tabKey];
  const missingForTab = completeness.missingItems.filter(
    (item) => item.tabKey === tabKey
  );

  const title = TAB_TITLES[tabKey] || tabProgress?.label || 'Record Details';
  const progressText = tabProgress
    ? `${tabProgress.completedSections} of ${tabProgress.totalSections} sections complete`
    : '';

  const f = profile.extras?.fields || {};
  const lists = profile.extras?.lists || {};
  const root = profile.employee || {};
  const rawEffectiveFrom =
    (profile as Record<string, unknown>).effective_from ??
    f.effective_from ??
    f.effectiveFrom ??
    null;

  const inForceSince: string | null =
    typeof rawEffectiveFrom === 'string' ||
    typeof rawEffectiveFrom === 'number' ||
    rawEffectiveFrom instanceof Date
      ? String(rawEffectiveFrom)
      : null;

  const activeChoiceLabel =
    sectionChoices.find((s) => s.id === activeHistorySection)?.label ||
    sectionChoices[0]?.label ||
    title;

  return (
    <div className="space-y-3" data-testid={`record-tab-${tabKey}`}>
      {/* 1. Page Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-2">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            {title}
          </h2>
          {progressText && (
            <p className="mt-1 text-xs font-medium text-muted-foreground tabular-nums">
              {progressText}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasVersions && (
            <Button
              variant={isHistoryOpen ? 'default' : 'outline'}
              size="sm"
              onClick={() => setIsHistoryOpen((prev) => !prev)}
              aria-expanded={isHistoryOpen}
              className="gap-1.5 min-h-9"
              data-testid="toggle-section-history-btn"
            >
              <History className="size-3.5" aria-hidden="true" />
              History of this section
            </Button>
          )}

          {canEdit && !asOfVersion && (
            <Button
              variant="outline"
              size="sm"
              asChild
              className="gap-1.5 min-h-9"
              data-testid="edit-section-btn"
            >
              <Link scroll={false} href={employeeFixLink(employeeId, tabKey)}>
                <Pencil className="size-3.5" aria-hidden="true" />
                Edit this section
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* 2. Missing Banner from progress engine */}
      <MissingBanner
        missingItems={missingForTab}
        employeeId={employeeId}
        canEdit={canEdit && !asOfVersion}
        isAsOf={Boolean(asOfVersion)}
      />

      {/* 3. Main Area: Cards + Side History Panel */}
      <div className="flex flex-col gap-6 min-[1280px]:flex-row min-[1280px]:items-start">
        {/* Left Column: The Section Cards */}
        <div className="flex-1 min-w-0 space-y-3">
          {tabKey === 'personal' && (
            <>
              {/* Personal Information */}
              <SectionCard
                id="personal-info"
                title="Personal Information"
                status={sectionStatus('personal')}
                inForceSince={inForceSince}
              >
                <div className="divide-y divide-border/40">
                  <div className="flex items-center justify-between py-3.5 px-1">
                    <div className="space-y-0.5">
                      <span className="text-xs font-semibold text-foreground">Profile Photo</span>
                      <p className="text-[11px] text-muted-foreground">
                        {canEdit && !asOfVersion
                          ? "Click avatar to upload or change photo"
                          : "Employee profile avatar"}
                      </p>
                    </div>
                    <AvatarUploader
                      employeeId={canonicalEmployeeId}
                      fullName={
                        String(root.fullName || '') ||
                        [root.firstName, root.middleName, root.lastName].filter(Boolean).join(' ') ||
                        'Employee'
                      }
                      currentPhotoVersion={String(root.photoVersion || root.photoFileId || f.photoVersion || '') || undefined}
                      currentPhotoUrl={(root.photoUrl as string) || (f.photoUrl as string)}
                      canEdit={canEdit && !asOfVersion}
                      mode="edit"
                      size={56}
                    />
                  </div>
                  <FieldRow
                    label="Full Name"
                    value={
                      root.fullName ||
                      [root.firstName, root.middleName, root.lastName]
                        .filter(Boolean)
                        .join(' ')
                    }
                    fieldKey="firstName"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Date of Birth"
                    value={f.dateOfBirth}
                    type="date"
                    fieldKey="dateOfBirth"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                    actionWord="Choose"
                  />
                  <FieldRow
                    label="Gender"
                    value={f.gender}
                    fieldKey="gender"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                    actionWord="Choose"
                  />
                  <FieldRow
                    label="Nationality"
                    value={f.nationality}
                    fieldKey="nationality"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                    actionWord="Choose"
                  />
                  <FieldRow
                    label="Religion"
                    value={f.religion}
                    fieldKey="religion"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Place of Birth"
                    value={f.placeOfBirth}
                    fieldKey="placeOfBirth"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Country of Birth"
                    value={f.countryOfBirth}
                    fieldKey="countryOfBirth"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Mother Tongue"
                    value={f.motherTongue}
                    fieldKey="motherTongue"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Blood Group"
                    value={f.bloodGroup}
                    fieldKey="bloodGroup"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Marital Status"
                    value={f.maritalStatus}
                    fieldKey="maritalStatus"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                </div>
              </SectionCard>

              {/* Present Address */}
              <SectionCard
                id="present-address"
                title="Present Address"
                inForceSince={inForceSince}
              >
                <div className="divide-y divide-border/40">
                  <FieldRow
                    label="Flat / Apartment"
                    value={f.present_flat}
                    fieldKey="present_flat"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Building"
                    value={f.present_building}
                    fieldKey="present_building"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Street"
                    value={f.present_street}
                    fieldKey="present_street"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="City"
                    value={f.present_city}
                    fieldKey="present_city"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Country"
                    value={f.present_country}
                    fieldKey="present_country"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="PO Box"
                    value={f.present_poBox}
                    fieldKey="present_poBox"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Full Address"
                    value={f.present_address}
                    fieldKey="present_address"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                </div>
              </SectionCard>

              {/* Permanent Address */}
              <SectionCard
                id="permanent-address"
                title="Permanent Address"
                inForceSince={inForceSince}
              >
                <div className="divide-y divide-border/40">
                  <FieldRow
                    label="Flat / Apartment"
                    value={f.permanent_flat}
                    fieldKey="permanent_flat"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Building"
                    value={f.permanent_building}
                    fieldKey="permanent_building"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Street"
                    value={f.permanent_street}
                    fieldKey="permanent_street"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="City"
                    value={f.permanent_city}
                    fieldKey="permanent_city"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Country"
                    value={f.permanent_country}
                    fieldKey="permanent_country"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Address"
                    value={f.permanent_address}
                    fieldKey="permanent_address"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                </div>
              </SectionCard>

              {/* Contact Information */}
              <SectionCard
                id="contact-info"
                title="Contact Information"
                status={sectionStatus('contact')}
                inForceSince={inForceSince}
              >
                <div className="divide-y divide-border/40">
                  <FieldRow
                    label="Work Email"
                    value={f.workEmail}
                    type="email"
                    fieldKey="workEmail"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Personal Email"
                    value={f.personalEmail}
                    type="email"
                    fieldKey="personalEmail"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Mobile"
                    value={f.mobile}
                    type="phone"
                    fieldKey="mobile"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Alternative Phone"
                    value={f.alternateMobile}
                    type="phone"
                    fieldKey="alternateMobile"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Residence Phone"
                    value={f.residencePhone}
                    type="phone"
                    fieldKey="residencePhone"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                </div>
              </SectionCard>

              {/* Emergency Contacts */}
              <SectionCard
                id="emergency-contacts"
                title="Emergency Contacts"
                inForceSince={inForceSince}
              >
                <CollectionTable
                  columns={[
                    { key: 'name', label: 'Name' },
                    { key: 'relation', label: 'Relationship' },
                    { key: 'mobile', label: 'Mobile' },
                    { key: 'email', label: 'Email' },
                    { key: 'priority', label: 'Priority', kind: 'number' },
                  ]}
                  items={(lists.emergencyContacts || lists.emergency || []) as Array<Record<string, unknown>>}
                  fromDateKey="from"
                  toDateKey="to"
                  emptyMessage="No emergency contacts recorded."
                  canEdit={canEdit}
                  isAsOf={Boolean(asOfVersion)}
                  employeeId={employeeId}
                  sectionKey="contact"
                />
              </SectionCard>

              {/* Languages Known */}
              <SectionCard
                id="languages"
                title="Languages Known"
                status={sectionStatus('languages')}
                inForceSince={inForceSince}
              >
                <CollectionTable
                  columns={[
                    { key: 'language', label: 'Language' },
                    { key: 'read', label: 'Read', kind: 'boolean' },
                    { key: 'write', label: 'Write', kind: 'boolean' },
                    { key: 'speak', label: 'Speak', kind: 'boolean' },
                  ]}
                  items={(lists.languages || []) as Array<Record<string, unknown>>}
                  fromDateKey="from"
                  toDateKey="to"
                  emptyMessage="No languages recorded."
                  canEdit={canEdit}
                  isAsOf={Boolean(asOfVersion)}
                  employeeId={employeeId}
                  sectionKey="languages"
                />
              </SectionCard>
            </>
          )}

          {tabKey === 'career' && (
            <>
              {/* Qualifications */}
              <SectionCard
                id="qualifications"
                title="Qualifications"
                status={sectionStatus('qualification')}
                inForceSince={inForceSince}
              >
                <CollectionTable
                  columns={[
                    { key: 'qualification', label: 'Qualification' },
                    { key: 'university', label: 'Institution / University' },
                    { key: 'specialization', label: 'Specialization' },
                    { key: 'year', label: 'Year', kind: 'number' },
                    { key: 'marks', label: 'Marks' },
                  ]}
                  items={(lists.qualification || lists.qualifications || []) as Array<Record<string, unknown>>}
                  fromDateKey="startDate"
                  toDateKey="endDate"
                  emptyMessage="No formal qualifications recorded."
                  canEdit={canEdit}
                  isAsOf={Boolean(asOfVersion)}
                  employeeId={employeeId}
                  sectionKey="qualification"
                />
              </SectionCard>

              {/* Work Experience */}
              <SectionCard
                id="experience"
                title="Work Experience"
                status={sectionStatus('experience')}
                inForceSince={inForceSince}
              >
                <CollectionTable
                  columns={[
                    { key: 'employer', label: 'Employer' },
                    { key: 'designation', label: 'Designation' },
                    { key: 'location', label: 'Location' },
                  ]}
                  items={(lists.experience || []) as Array<Record<string, unknown>>}
                  fromDateKey="startDate"
                  toDateKey="endDate"
                  emptyMessage="First job / No previous experience recorded."
                  canEdit={canEdit}
                  isAsOf={Boolean(asOfVersion)}
                  employeeId={employeeId}
                  sectionKey="experience"
                />
              </SectionCard>

              {/* Skills */}
              <SectionCard
                id="skills"
                title="Skills"
                status={sectionStatus('skills')}
                inForceSince={inForceSince}
              >
                <CollectionTable
                  columns={[
                    { key: 'category', label: 'Category' },
                    { key: 'description', label: 'Skill' },
                    { key: 'rating', label: 'Rating', kind: 'number' },
                    { key: 'remarks', label: 'Remarks' },
                  ]}
                  items={(lists.skills || []) as Array<Record<string, unknown>>}
                  fromDateKey="from"
                  toDateKey="to"
                  emptyMessage="No skills recorded."
                  canEdit={canEdit}
                  isAsOf={Boolean(asOfVersion)}
                  employeeId={employeeId}
                  sectionKey="skills"
                />
              </SectionCard>

              {/* Awards */}
              <SectionCard
                id="awards"
                title="Awards"
                status="optional"
                inForceSince={inForceSince}
              >
                <CollectionTable
                  columns={[
                    { key: 'type', label: 'Award' },
                    { key: 'year', label: 'Year', kind: 'number' },
                    { key: 'date', label: 'Date', kind: 'date' },
                    { key: 'remarks', label: 'Remarks' },
                  ]}
                  items={(lists.awards || []) as Array<Record<string, unknown>>}
                  fromDateKey="from"
                  toDateKey="to"
                  emptyMessage="No awards recorded."
                  canEdit={canEdit}
                  isAsOf={Boolean(asOfVersion)}
                  employeeId={employeeId}
                  sectionKey="awards"
                />
              </SectionCard>

              {/* Disciplinary Records: Locked for unauthorized users */}
              {isDisciplinaryRestricted ? (
                <LockedSectionCard
                  title="Disciplinary Records"
                  reason="You do not have permission to view sensitive disciplinary records."
                />
              ) : (
                <SectionCard
                  id="disciplinary"
                  title="Disciplinary Records"
                  status="optional"
                  inForceSince={inForceSince}
                >
                  <CollectionTable
                    columns={[
                      { key: 'type', label: 'Type' },
                      { key: 'date', label: 'Date', kind: 'date' },
                      { key: 'status', label: 'Status' },
                      { key: 'remarks', label: 'Remarks' },
                    ]}
                    items={(lists.disciplinary || []) as Array<Record<string, unknown>>}
                    fromDateKey="from"
                    toDateKey="to"
                    emptyMessage="No disciplinary records recorded."
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                    employeeId={employeeId}
                    sectionKey="disciplinary"
                  />
                </SectionCard>
              )}
            </>
          )}

          {tabKey === 'family' && (
            <>
              {/* Family Members & Dependants */}
              <SectionCard
                id="family"
                title="Family Members & Dependants"
                status={sectionStatus('family')}
                inForceSince={inForceSince}
              >
                <CollectionTable
                  columns={[
                    { key: 'name', label: 'Name' },
                    { key: 'relation', label: 'Relationship' },
                    { key: 'gender', label: 'Gender' },
                    { key: 'dob', label: 'Date of Birth', kind: 'date' },
                    { key: 'nationality', label: 'Nationality' },
                    { key: 'insurance', label: 'Insurance', kind: 'boolean' },
                  ]}
                  items={(lists.family || []) as Array<Record<string, unknown>>}
                  fromDateKey="from"
                  toDateKey="to"
                  emptyMessage="No dependants recorded."
                  canEdit={canEdit}
                  isAsOf={Boolean(asOfVersion)}
                  employeeId={employeeId}
                  sectionKey="family"
                />
              </SectionCard>

              {/* Family Sponsorship */}
              <SectionCard
                id="sponsorship"
                title="Family Sponsorship"
                status="optional"
                inForceSince={inForceSince}
              >
                <CollectionTable
                  columns={[
                    { key: 'name', label: 'Name' },
                    { key: 'relation', label: 'Relationship' },
                  ]}
                  items={(lists.sponsorship || []) as Array<Record<string, unknown>>}
                  fromDateKey="visaStartDate"
                  toDateKey="visaEndDate"
                  emptyMessage="No sponsored dependants recorded."
                  canEdit={canEdit}
                  isAsOf={Boolean(asOfVersion)}
                  employeeId={employeeId}
                  sectionKey="sponsorship"
                />
              </SectionCard>

              {/* Religious Leave */}
              {isReligiousLeaveRestricted ? (
                <LockedSectionCard
                  title="Religious Leave"
                  reason="You do not have permission to view sensitive religious leave records."
                />
              ) : (
                <SectionCard
                  id="religious-leave"
                  title="Religious Leave"
                  status="optional"
                  inForceSince={inForceSince}
                >
                  <div className="divide-y divide-border/40">
                    <FieldRow
                      label="Details"
                      value={f.religiousLeaveDetails || f.religious_leave || 'Not applicable'}
                      fieldKey="religiousLeave"
                      employeeId={employeeId}
                      canEdit={canEdit}
                      isAsOf={Boolean(asOfVersion)}
                    />
                    <FieldRow
                      label="Eligible"
                      value={f.religiousLeaveEligible}
                      type="boolean"
                      fieldKey="religiousLeaveEligible"
                      employeeId={employeeId}
                      canEdit={canEdit}
                      isAsOf={Boolean(asOfVersion)}
                    />
                  </div>
                </SectionCard>
              )}
            </>
          )}

          {tabKey === 'documents' && (
            <EmployeeDocumentsSection
              mode={canEdit && !asOfVersion ? "edit" : "view"}
              employeeId={canonicalEmployeeId}
              canManage={canEdit && !asOfVersion && can("EMPLOYEE_DOCUMENT_MANAGE")}
              canViewSensitive={canViewSensitive}
              initialOpenType={initialOpenDocType}
              onInitialOpenHandled={onInitialOpenHandled}
            />
          )}

          {tabKey === 'benefits' && (
            <>
              {/* Benefits & Allowances */}
              <SectionCard
                id="benefits"
                title="Benefits & Allowances"
                status={sectionStatus('benefits')}
                inForceSince={inForceSince}
              >
                <CollectionTable
                  columns={[
                    { key: 'benefit', label: 'Benefit' },
                    { key: 'beneficiary', label: 'Beneficiary' },
                    { key: 'frequency', label: 'Frequency' },
                    { key: 'amount', label: 'Amount', kind: 'number' },
                    { key: 'currency', label: 'Currency' },
                  ]}
                  items={(lists.benefits || []) as Array<Record<string, unknown>>}
                  fromDateKey="startDate"
                  toDateKey="endDate"
                  emptyMessage="No benefits recorded."
                  canEdit={canEdit}
                  isAsOf={Boolean(asOfVersion)}
                  employeeId={employeeId}
                  sectionKey="benefits"
                />
              </SectionCard>

              {/* Housing / Tenancy */}
              <SectionCard
                id="housing"
                title="Housing / Tenancy"
                status={sectionStatus('tenancy')}
                inForceSince={inForceSince}
              >
                <div className="divide-y divide-border/40">
                  <FieldRow
                    label="Tenancy Type"
                    value={f.tenancyType}
                    fieldKey="tenancyType"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Contract Holder"
                    value={f.tenancyName}
                    fieldKey="tenancyName"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Start Date"
                    value={f.tenancyStartDate}
                    type="date"
                    fieldKey="tenancyStartDate"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="End Date"
                    value={f.tenancyEndDate}
                    type="date"
                    fieldKey="tenancyEndDate"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Address"
                    value={f.tenancyAddress}
                    fieldKey="tenancyAddress"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                </div>
              </SectionCard>

              {/* Assets Notice */}
              <SectionCard id="assets" title="Assets" status="optional">
                <div className="flex items-start gap-3 rounded-xl border border-border/60 bg-muted/30 p-4 text-start">
                  <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Assets are not supplied by this Employee API and cannot be edited here.
                  </p>
                </div>
              </SectionCard>
            </>
          )}

          {tabKey === 'assignment' && (
            <>
              {/* Organization & Designation */}
              <SectionCard
                id="org-designation"
                title="Organization & Designation"
                status={sectionStatus('assign')}
                inForceSince={inForceSince}
              >
                <div className="divide-y divide-border/40">
                  <FieldRow
                    label="Legal Employer"
                    value={root.companyName}
                    fieldKey="companyName"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Business Unit"
                    value={f.businessUnit}
                    fieldKey="businessUnit"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Main Department"
                    value={f.department}
                    fieldKey="department"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Section"
                    value={f.section}
                    fieldKey="section"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Organization Unit"
                    value={f.orgUnitId}
                    fieldKey="orgUnitId"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Designation / Position"
                    value={f.position}
                    fieldKey="position"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Grade"
                    value={f.gradeName || f.gradeId}
                    fieldKey="gradeId"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Reporting Manager"
                    value={f.reportingManager}
                    fieldKey="reportingManager"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Cost Center"
                    value={f.costCenter}
                    fieldKey="costCenter"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Site Code"
                    value={f.siteCode}
                    fieldKey="siteCode"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                </div>
              </SectionCard>

              {/* Work Setup & Arrangement */}
              <SectionCard
                id="work-setup"
                title="Work Setup & Arrangement"
                inForceSince={inForceSince}
              >
                <div className="divide-y divide-border/40">
                  <FieldRow
                    label="Work Location"
                    value={f.location}
                    fieldKey="location"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Work Arrangement"
                    value={f.workArrangement}
                    type="friendly"
                    fieldKey="workArrangement"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Shift"
                    value={f.shift}
                    fieldKey="shift"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Contract End Date"
                    value={f.contractEndDate}
                    type="date"
                    fieldKey="contractEndDate"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Outsourced Employee"
                    value={f.outsourced}
                    type="boolean"
                    fieldKey="outsourced"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Overtime Eligible"
                    value={f.otEligible}
                    type="boolean"
                    fieldKey="otEligible"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Attendance Tracking Required"
                    value={f.attendanceRequired}
                    type="boolean"
                    fieldKey="attendanceRequired"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                  <FieldRow
                    label="Vendor"
                    value={f.vendorId || f.vendorName}
                    fieldKey="vendorId"
                    employeeId={employeeId}
                    canEdit={canEdit}
                    isAsOf={Boolean(asOfVersion)}
                  />
                </div>
              </SectionCard>

              {/* Approval Rights */}
              <SectionCard
                id="approval-rights"
                title="Approval Rights"
                status="optional"
                inForceSince={inForceSince}
              >
                <CollectionTable
                  columns={[
                    { key: 'applicationType', label: 'Application Type' },
                    { key: 'approver', label: 'Approver' },
                    { key: 'priority', label: 'Priority', kind: 'number' },
                  ]}
                  items={(lists.approval || lists.approvalRights || []) as Array<Record<string, unknown>>}
                  fromDateKey="effectiveFrom"
                  toDateKey="effectiveTo"
                  emptyMessage="No specific approval rights configured."
                  canEdit={canEdit}
                  isAsOf={Boolean(asOfVersion)}
                  employeeId={employeeId}
                  sectionKey="approval"
                />
              </SectionCard>
            </>
          )}
        </div>

        {/* Right Side Column for Section History Panel at >= 1280px */}
        {hasVersions && isHistoryOpen && (
          <aside
            id="section-history-container"
            className="hidden min-[1280px]:block w-80 xl:w-96 shrink-0 sticky top-20"
            aria-label="Section history side column"
          >
            {sectionChoices.length > 1 && (
              <div className="mb-2 flex flex-wrap gap-1 p-1 bg-muted/40 rounded-xl border border-border/50">
                {sectionChoices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => setActiveHistorySection(choice.id)}
                    className={cn(
                      'px-2 py-1 text-xs font-semibold rounded-lg transition-colors',
                      activeHistorySection === choice.id
                        ? 'bg-card text-foreground shadow-2xs border border-border/60'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
            )}
            <SectionHistoryPanel
              employeeId={employeeId}
              section={activeHistorySection}
              sectionLabel={activeChoiceLabel}
              onSelectVersion={onSelectVersion}
              onOpenHistoryTab={onOpenHistoryTab}
              onClose={() => setIsHistoryOpen(false)}
            />
          </aside>
        )}
      </div>

      {/* Bottom Sheet for Section History Panel below 1280px */}
      {hasVersions && isHistoryOpen && (
        <div className="min-[1280px]:hidden">
          <Sheet open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
            <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto p-4 sm:p-6">
              {sectionChoices.length > 1 && (
                <div className="mb-3 flex flex-wrap gap-1 p-1 bg-muted/40 rounded-xl border border-border/50">
                  {sectionChoices.map((choice) => (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => setActiveHistorySection(choice.id)}
                      className={cn(
                        'px-2 py-1 text-xs font-semibold rounded-lg transition-colors',
                        activeHistorySection === choice.id
                          ? 'bg-card text-foreground shadow-2xs border border-border/60'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {choice.label}
                    </button>
                  ))}
                </div>
              )}
              <SectionHistoryPanel
                employeeId={employeeId}
                section={activeHistorySection}
                sectionLabel={activeChoiceLabel}
                onSelectVersion={onSelectVersion}
                onOpenHistoryTab={onOpenHistoryTab}
                onClose={() => setIsHistoryOpen(false)}
              />
            </SheetContent>
          </Sheet>
        </div>
      )}
    </div>
  );
}
