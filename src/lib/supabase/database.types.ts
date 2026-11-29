export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      access_audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json
          id: number
          target_email: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details: Json
          id?: never
          target_email: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          id?: never
          target_email?: string
        }
        Relationships: []
      }
      app_access_grants: {
        Row: {
          active: boolean
          email: string
          provider: string
          role: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          email: string
          provider: string
          role: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          email?: string
          provider?: string
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      app_memberships: {
        Row: {
          active: boolean
          created_at: string
          email: string
          role: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          email: string
          role: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      cohort_memberships: {
        Row: {
          cohort_id: string
          employee_id: string
          id: string
          joined_on: string
          left_on: string | null
        }
        Insert: {
          cohort_id: string
          employee_id: string
          id?: string
          joined_on?: string
          left_on?: string | null
        }
        Update: {
          cohort_id?: string
          employee_id?: string
          id?: string
          joined_on?: string
          left_on?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cohort_memberships_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cohort_memberships_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_compliance_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cohort_memberships_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["employee_id"]
          },
          {
            foreignKeyName: "cohort_memberships_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      cohorts: {
        Row: {
          active: boolean
          code: string
          created_at: string
          description: string | null
          id: string
          label: string
        }
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          description?: string | null
          id?: string
          label: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          label?: string
        }
        Relationships: []
      }
      compliance_audit_events: {
        Row: {
          actor_id: string | null
          changed_fields: string[]
          created_at: string
          entity_id: string
          entity_table: string
          id: number
          operation: string
        }
        Insert: {
          actor_id?: string | null
          changed_fields?: string[]
          created_at?: string
          entity_id: string
          entity_table: string
          id?: never
          operation: string
        }
        Update: {
          actor_id?: string | null
          changed_fields?: string[]
          created_at?: string
          entity_id?: string
          entity_table?: string
          id?: never
          operation?: string
        }
        Relationships: []
      }
      compliance_scoring_versions: {
        Row: {
          approval_status: string
          approved_at: string | null
          approved_by: string | null
          code: string
          definition: Json
          id: string
          version: number
        }
        Insert: {
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          code: string
          definition?: Json
          id?: string
          version: number
        }
        Update: {
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          code?: string
          definition?: Json
          id?: string
          version?: number
        }
        Relationships: []
      }
      compliance_snapshots: {
        Row: {
          applicable_count: number | null
          as_of_date: string
          calculation_state: string
          completed_count: number | null
          created_at: string
          employee_id: string
          id: string
          missing_count: number | null
          sample_percent: number | null
          scoring_version_id: string | null
          sign_count: number | null
          submit_count: number | null
        }
        Insert: {
          applicable_count?: number | null
          as_of_date: string
          calculation_state: string
          completed_count?: number | null
          created_at?: string
          employee_id: string
          id?: string
          missing_count?: number | null
          sample_percent?: number | null
          scoring_version_id?: string | null
          sign_count?: number | null
          submit_count?: number | null
        }
        Update: {
          applicable_count?: number | null
          as_of_date?: string
          calculation_state?: string
          completed_count?: number | null
          created_at?: string
          employee_id?: string
          id?: string
          missing_count?: number | null
          sample_percent?: number | null
          scoring_version_id?: string | null
          sign_count?: number | null
          submit_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "compliance_snapshots_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_compliance_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_snapshots_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["employee_id"]
          },
          {
            foreignKeyName: "compliance_snapshots_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_snapshots_scoring_version_id_fkey"
            columns: ["scoring_version_id"]
            isOneToOne: false
            referencedRelation: "compliance_scoring_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      document_categories: {
        Row: {
          code: string
          id: string
          label: string
          sort_order: number
        }
        Insert: {
          code: string
          id?: string
          label: string
          sort_order?: number
        }
        Update: {
          code?: string
          id?: string
          label?: string
          sort_order?: number
        }
        Relationships: []
      }
      document_definitions: {
        Row: {
          active: boolean
          category_id: string
          code: string
          counts_toward_compliance: boolean
          created_at: string
          display_name: string
          id: string
          input_kind: string | null
          source_data_type: string
        }
        Insert: {
          active?: boolean
          category_id: string
          code: string
          counts_toward_compliance?: boolean
          created_at?: string
          display_name: string
          id?: string
          input_kind?: string | null
          source_data_type?: string
        }
        Update: {
          active?: boolean
          category_id?: string
          code?: string
          counts_toward_compliance?: boolean
          created_at?: string
          display_name?: string
          id?: string
          input_kind?: string | null
          source_data_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_definitions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "document_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      document_import_mappings: {
        Row: {
          document_id: string
          id: string
          layout_id: string
          source_category: string
          source_label: string
          source_row: number
          source_rule_evidence: Json
        }
        Insert: {
          document_id: string
          id?: string
          layout_id: string
          source_category: string
          source_label: string
          source_row: number
          source_rule_evidence?: Json
        }
        Update: {
          document_id?: string
          id?: string
          layout_id?: string
          source_category?: string
          source_label?: string
          source_row?: number
          source_rule_evidence?: Json
        }
        Relationships: [
          {
            foreignKeyName: "document_import_mappings_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "document_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_import_mappings_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["document_id"]
          },
          {
            foreignKeyName: "document_import_mappings_layout_id_fkey"
            columns: ["layout_id"]
            isOneToOne: false
            referencedRelation: "workbook_layouts"
            referencedColumns: ["id"]
          },
        ]
      }
      document_receipts: {
        Row: {
          created_at: string
          evidence_key: string | null
          id: string
          obligation_id: string
          occurred_on: string
          receipt_kind: string
          verified_at: string | null
          verified_by: string | null
          void_reason: string | null
          voided_at: string | null
        }
        Insert: {
          created_at?: string
          evidence_key?: string | null
          id?: string
          obligation_id: string
          occurred_on: string
          receipt_kind: string
          verified_at?: string | null
          verified_by?: string | null
          void_reason?: string | null
          voided_at?: string | null
        }
        Update: {
          created_at?: string
          evidence_key?: string | null
          id?: string
          obligation_id?: string
          occurred_on?: string
          receipt_kind?: string
          verified_at?: string | null
          verified_by?: string | null
          void_reason?: string | null
          voided_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_receipts_obligation_id_fkey"
            columns: ["obligation_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["obligation_id"]
          },
          {
            foreignKeyName: "document_receipts_obligation_id_fkey"
            columns: ["obligation_id"]
            isOneToOne: false
            referencedRelation: "employee_obligation_status"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_receipts_obligation_id_fkey"
            columns: ["obligation_id"]
            isOneToOne: false
            referencedRelation: "employee_obligations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_receipts_obligation_id_fkey"
            columns: ["obligation_id"]
            isOneToOne: false
            referencedRelation: "renewal_forecast"
            referencedColumns: ["id"]
          },
        ]
      }
      document_rule_versions: {
        Row: {
          approval_status: string
          approved_at: string | null
          approved_by: string | null
          authority_reference: string
          calendar_basis: string
          created_at: string
          document_id: string
          effective_from: string | null
          effective_until: string | null
          id: string
          initial_due_mode: string
          initial_quantity: number | null
          initial_unit: string | null
          initial_warning_mode: string
          initial_warning_quantity: number | null
          initial_warning_unit: string | null
          renewal_mode: string
          renewal_quantity: number | null
          renewal_unit: string | null
          renewal_warning_mode: string
          renewal_warning_quantity: number | null
          renewal_warning_unit: string | null
          version: number
        }
        Insert: {
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          authority_reference?: string
          calendar_basis?: string
          created_at?: string
          document_id: string
          effective_from?: string | null
          effective_until?: string | null
          id?: string
          initial_due_mode?: string
          initial_quantity?: number | null
          initial_unit?: string | null
          initial_warning_mode?: string
          initial_warning_quantity?: number | null
          initial_warning_unit?: string | null
          renewal_mode?: string
          renewal_quantity?: number | null
          renewal_unit?: string | null
          renewal_warning_mode?: string
          renewal_warning_quantity?: number | null
          renewal_warning_unit?: string | null
          version: number
        }
        Update: {
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          authority_reference?: string
          calendar_basis?: string
          created_at?: string
          document_id?: string
          effective_from?: string | null
          effective_until?: string | null
          id?: string
          initial_due_mode?: string
          initial_quantity?: number | null
          initial_unit?: string | null
          initial_warning_mode?: string
          initial_warning_quantity?: number | null
          initial_warning_unit?: string | null
          renewal_mode?: string
          renewal_quantity?: number | null
          renewal_unit?: string | null
          renewal_warning_mode?: string
          renewal_warning_quantity?: number | null
          renewal_warning_unit?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "document_rule_versions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "document_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_rule_versions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["document_id"]
          },
        ]
      }
      document_templates: {
        Row: {
          active: boolean
          document_id: string
          id: string
          label: string
        }
        Insert: {
          active?: boolean
          document_id: string
          id?: string
          label: string
        }
        Update: {
          active?: boolean
          document_id?: string
          id?: string
          label?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_templates_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "document_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_templates_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["document_id"]
          },
        ]
      }
      employee_credentials: {
        Row: {
          credential_name: string
          credential_type: string
          earned_on: string | null
          employee_id: string
          id: string
          school_name: string | null
        }
        Insert: {
          credential_name: string
          credential_type: string
          earned_on?: string | null
          employee_id: string
          id?: string
          school_name?: string | null
        }
        Update: {
          credential_name?: string
          credential_type?: string
          earned_on?: string | null
          employee_id?: string
          id?: string
          school_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_credentials_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_compliance_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_credentials_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["employee_id"]
          },
          {
            foreignKeyName: "employee_credentials_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_obligations: {
        Row: {
          applicability: string
          applicability_reason: string | null
          created_at: string
          cycle_key: string
          cycle_kind: string
          document_id: string
          employee_id: string
          expires_on: string | null
          follow_up_user_id: string | null
          id: string
          initial_due_on: string | null
          initial_warning_on: string | null
          is_current: boolean
          renewal_due_on: string | null
          renewal_warning_on: string | null
          required_input: string | null
          resolution: string
          resolution_reason: string | null
          rule_version_id: string
          updated_at: string
        }
        Insert: {
          applicability?: string
          applicability_reason?: string | null
          created_at?: string
          cycle_key: string
          cycle_kind?: string
          document_id: string
          employee_id: string
          expires_on?: string | null
          follow_up_user_id?: string | null
          id?: string
          initial_due_on?: string | null
          initial_warning_on?: string | null
          is_current?: boolean
          renewal_due_on?: string | null
          renewal_warning_on?: string | null
          required_input?: string | null
          resolution?: string
          resolution_reason?: string | null
          rule_version_id: string
          updated_at?: string
        }
        Update: {
          applicability?: string
          applicability_reason?: string | null
          created_at?: string
          cycle_key?: string
          cycle_kind?: string
          document_id?: string
          employee_id?: string
          expires_on?: string | null
          follow_up_user_id?: string | null
          id?: string
          initial_due_on?: string | null
          initial_warning_on?: string | null
          is_current?: boolean
          renewal_due_on?: string | null
          renewal_warning_on?: string | null
          required_input?: string | null
          resolution?: string
          resolution_reason?: string | null
          rule_version_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_obligations_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "document_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_obligations_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["document_id"]
          },
          {
            foreignKeyName: "employee_obligations_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_compliance_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_obligations_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["employee_id"]
          },
          {
            foreignKeyName: "employee_obligations_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_obligations_rule_version_id_document_id_fkey"
            columns: ["rule_version_id", "document_id"]
            isOneToOne: false
            referencedRelation: "document_rule_versions"
            referencedColumns: ["id", "document_id"]
          },
        ]
      }
      employee_scope_grants: {
        Row: {
          cohort_id: string | null
          created_at: string
          employee_id: string | null
          expires_at: string | null
          id: string
          user_id: string
        }
        Insert: {
          cohort_id?: string | null
          created_at?: string
          employee_id?: string | null
          expires_at?: string | null
          id?: string
          user_id: string
        }
        Update: {
          cohort_id?: string | null
          created_at?: string
          employee_id?: string | null
          expires_at?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_scope_grants_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_scope_grants_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_compliance_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_scope_grants_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["employee_id"]
          },
          {
            foreignKeyName: "employee_scope_grants_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_workbook_items: {
        Row: {
          category: string
          document_id: string | null
          employee_id: string
          id: string
          initial_due: Json | null
          label: string
          notes: Json | null
          received: Json | null
          renewal_due: Json | null
          renewal_period: Json | null
          source_row: number
        }
        Insert: {
          category: string
          document_id?: string | null
          employee_id: string
          id?: string
          initial_due?: Json | null
          label: string
          notes?: Json | null
          received?: Json | null
          renewal_due?: Json | null
          renewal_period?: Json | null
          source_row: number
        }
        Update: {
          category?: string
          document_id?: string | null
          employee_id?: string
          id?: string
          initial_due?: Json | null
          label?: string
          notes?: Json | null
          received?: Json | null
          renewal_due?: Json | null
          renewal_period?: Json | null
          source_row?: number
        }
        Relationships: [
          {
            foreignKeyName: "employee_workbook_items_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "document_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_workbook_items_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["document_id"]
          },
          {
            foreignKeyName: "employee_workbook_items_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_compliance_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_workbook_items_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["employee_id"]
          },
          {
            foreignKeyName: "employee_workbook_items_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          archived_at: string | null
          created_at: string
          driver_eligibility: string
          employee_code: string
          employment_status: string
          employment_type_id: string | null
          first_name: string
          hire_category_id: string | null
          id: string
          is_synthetic: boolean
          job_title: string | null
          last_name: string
          start_date: string | null
          supervisor_id: string | null
          termination_date: string | null
          updated_at: string
          work_email: string | null
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          driver_eligibility?: string
          employee_code: string
          employment_status?: string
          employment_type_id?: string | null
          first_name: string
          hire_category_id?: string | null
          id?: string
          is_synthetic?: boolean
          job_title?: string | null
          last_name: string
          start_date?: string | null
          supervisor_id?: string | null
          termination_date?: string | null
          updated_at?: string
          work_email?: string | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          driver_eligibility?: string
          employee_code?: string
          employment_status?: string
          employment_type_id?: string | null
          first_name?: string
          hire_category_id?: string | null
          id?: string
          is_synthetic?: boolean
          job_title?: string | null
          last_name?: string
          start_date?: string | null
          supervisor_id?: string | null
          termination_date?: string | null
          updated_at?: string
          work_email?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_employment_type_id_fkey"
            columns: ["employment_type_id"]
            isOneToOne: false
            referencedRelation: "employment_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_hire_category_id_fkey"
            columns: ["hire_category_id"]
            isOneToOne: false
            referencedRelation: "hire_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "employee_compliance_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["employee_id"]
          },
          {
            foreignKeyName: "employees_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employment_types: {
        Row: {
          code: string
          id: string
          label: string
        }
        Insert: {
          code: string
          id?: string
          label: string
        }
        Update: {
          code?: string
          id?: string
          label?: string
        }
        Relationships: []
      }
      hire_categories: {
        Row: {
          code: string
          id: string
          label: string
        }
        Insert: {
          code: string
          id?: string
          label: string
        }
        Update: {
          code?: string
          id?: string
          label?: string
        }
        Relationships: []
      }
      import_batches: {
        Row: {
          committed_at: string | null
          committed_by: string | null
          created_at: string
          created_by: string
          id: string
          is_synthetic: boolean
          layout_id: string
          sheet_count: number
          status: string
          workbook_sha256: string
        }
        Insert: {
          committed_at?: string | null
          committed_by?: string | null
          created_at?: string
          created_by: string
          id?: string
          is_synthetic?: boolean
          layout_id: string
          sheet_count: number
          status?: string
          workbook_sha256: string
        }
        Update: {
          committed_at?: string | null
          committed_by?: string | null
          created_at?: string
          created_by?: string
          id?: string
          is_synthetic?: boolean
          layout_id?: string
          sheet_count?: number
          status?: string
          workbook_sha256?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_batches_layout_id_fkey"
            columns: ["layout_id"]
            isOneToOne: false
            referencedRelation: "workbook_layouts"
            referencedColumns: ["id"]
          },
        ]
      }
      import_sheet_rows: {
        Row: {
          batch_id: string
          employee_code: string | null
          id: string
          issues: Json
          normalized_payload: Json
          record_kind: string
          sheet_ordinal: number
          source_row: number
          validation_status: string
        }
        Insert: {
          batch_id: string
          employee_code?: string | null
          id?: string
          issues?: Json
          normalized_payload: Json
          record_kind: string
          sheet_ordinal: number
          source_row: number
          validation_status?: string
        }
        Update: {
          batch_id?: string
          employee_code?: string | null
          id?: string
          issues?: Json
          normalized_payload?: Json
          record_kind?: string
          sheet_ordinal?: number
          source_row?: number
          validation_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_sheet_rows_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "import_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      reminder_events: {
        Row: {
          channel: string
          created_at: string
          delivery_state: string
          event_date: string
          event_kind: string
          id: string
          is_test: boolean
          message_id: string | null
          obligation_id: string
          recipient_id: string
        }
        Insert: {
          channel: string
          created_at?: string
          delivery_state?: string
          event_date: string
          event_kind: string
          id?: string
          is_test?: boolean
          message_id?: string | null
          obligation_id: string
          recipient_id: string
        }
        Update: {
          channel?: string
          created_at?: string
          delivery_state?: string
          event_date?: string
          event_kind?: string
          id?: string
          is_test?: boolean
          message_id?: string | null
          obligation_id?: string
          recipient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminder_events_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "reminder_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reminder_events_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "sent_reminder_history"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reminder_events_obligation_id_fkey"
            columns: ["obligation_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["obligation_id"]
          },
          {
            foreignKeyName: "reminder_events_obligation_id_fkey"
            columns: ["obligation_id"]
            isOneToOne: false
            referencedRelation: "employee_obligation_status"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reminder_events_obligation_id_fkey"
            columns: ["obligation_id"]
            isOneToOne: false
            referencedRelation: "employee_obligations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reminder_events_obligation_id_fkey"
            columns: ["obligation_id"]
            isOneToOne: false
            referencedRelation: "renewal_forecast"
            referencedColumns: ["id"]
          },
        ]
      }
      reminder_messages: {
        Row: {
          body_snapshot: Json
          created_at: string
          delivery_state: string
          id: string
          is_test: boolean
          message_kind: string
          previous_digest_id: string | null
          recipient_id: string
          sender_email: string | null
          sent_at: string | null
          subject: string
        }
        Insert: {
          body_snapshot?: Json
          created_at?: string
          delivery_state?: string
          id?: string
          is_test?: boolean
          message_kind: string
          previous_digest_id?: string | null
          recipient_id: string
          sender_email?: string | null
          sent_at?: string | null
          subject: string
        }
        Update: {
          body_snapshot?: Json
          created_at?: string
          delivery_state?: string
          id?: string
          is_test?: boolean
          message_kind?: string
          previous_digest_id?: string | null
          recipient_id?: string
          sender_email?: string | null
          sent_at?: string | null
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminder_messages_previous_digest_id_fkey"
            columns: ["previous_digest_id"]
            isOneToOne: false
            referencedRelation: "reminder_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reminder_messages_previous_digest_id_fkey"
            columns: ["previous_digest_id"]
            isOneToOne: false
            referencedRelation: "sent_reminder_history"
            referencedColumns: ["id"]
          },
        ]
      }
      reminder_preferences: {
        Row: {
          browser_enabled: boolean
          digest_enabled: boolean
          digest_local_time: string | null
          digest_lookahead: string
          digest_weekday: number | null
          due_delivery: string
          id: string
          include_overdue: boolean
          time_zone: string
          user_id: string
        }
        Insert: {
          browser_enabled?: boolean
          digest_enabled?: boolean
          digest_local_time?: string | null
          digest_lookahead?: string
          digest_weekday?: number | null
          due_delivery?: string
          id?: string
          include_overdue?: boolean
          time_zone?: string
          user_id: string
        }
        Update: {
          browser_enabled?: boolean
          digest_enabled?: boolean
          digest_local_time?: string | null
          digest_lookahead?: string
          digest_weekday?: number | null
          due_delivery?: string
          id?: string
          include_overdue?: boolean
          time_zone?: string
          user_id?: string
        }
        Relationships: []
      }
      rule_applicability: {
        Row: {
          cohort_id: string | null
          driver_condition: string
          employment_type_id: string | null
          hire_category_id: string | null
          id: string
          is_required: boolean
          rule_version_id: string
        }
        Insert: {
          cohort_id?: string | null
          driver_condition?: string
          employment_type_id?: string | null
          hire_category_id?: string | null
          id?: string
          is_required?: boolean
          rule_version_id: string
        }
        Update: {
          cohort_id?: string | null
          driver_condition?: string
          employment_type_id?: string | null
          hire_category_id?: string | null
          id?: string
          is_required?: boolean
          rule_version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rule_applicability_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rule_applicability_employment_type_id_fkey"
            columns: ["employment_type_id"]
            isOneToOne: false
            referencedRelation: "employment_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rule_applicability_hire_category_id_fkey"
            columns: ["hire_category_id"]
            isOneToOne: false
            referencedRelation: "hire_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rule_applicability_rule_version_id_fkey"
            columns: ["rule_version_id"]
            isOneToOne: false
            referencedRelation: "document_rule_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_report_filters: {
        Row: {
          created_at: string
          filters: Json
          id: string
          label: string
          report_key: string
          user_id: string
        }
        Insert: {
          created_at?: string
          filters: Json
          id?: string
          label: string
          report_key: string
          user_id: string
        }
        Update: {
          created_at?: string
          filters?: Json
          id?: string
          label?: string
          report_key?: string
          user_id?: string
        }
        Relationships: []
      }
      template_versions: {
        Row: {
          body_text: string | null
          created_at: string
          effective_from: string | null
          id: string
          storage_key: string | null
          template_id: string
          version: number
        }
        Insert: {
          body_text?: string | null
          created_at?: string
          effective_from?: string | null
          id?: string
          storage_key?: string | null
          template_id: string
          version: number
        }
        Update: {
          body_text?: string | null
          created_at?: string
          effective_from?: string | null
          id?: string
          storage_key?: string | null
          template_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "template_versions_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "document_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      user_page_permissions: {
        Row: {
          allowed: boolean
          id: string
          page_key: string
          user_id: string
        }
        Insert: {
          allowed: boolean
          id?: string
          page_key: string
          user_id: string
        }
        Update: {
          allowed?: boolean
          id?: string
          page_key?: string
          user_id?: string
        }
        Relationships: []
      }
      workbook_layouts: {
        Row: {
          code: string
          id: string
          mapping: Json
          mapping_status: string
          sheet_kind: string
          template_sha256: string
          version: number
        }
        Insert: {
          code: string
          id?: string
          mapping: Json
          mapping_status?: string
          sheet_kind?: string
          template_sha256: string
          version: number
        }
        Update: {
          code?: string
          id?: string
          mapping?: Json
          mapping_status?: string
          sheet_kind?: string
          template_sha256?: string
          version?: number
        }
        Relationships: []
      }
    }
    Views: {
      employee_compliance_summary: {
        Row: {
          compliance_percent: number | null
          created_at: string | null
          driver_eligibility: string | null
          employee_code: string | null
          employment_status: string | null
          employment_type: string | null
          employment_type_id: string | null
          first_name: string | null
          hire_category: string | null
          hire_category_code: string | null
          hire_category_id: string | null
          id: string | null
          is_synthetic: boolean | null
          job_title: string | null
          last_name: string | null
          outstanding_count: number | null
          percentage_method: string | null
          recorded_applicable_count: number | null
          recorded_completed_count: number | null
          review_count: number | null
          signatures_needed: number | null
          snapshot_date: string | null
          start_date: string | null
          submissions_needed: number | null
          supervisor_id: string | null
          termination_date: string | null
          updated_at: string | null
          work_email: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_employment_type_id_fkey"
            columns: ["employment_type_id"]
            isOneToOne: false
            referencedRelation: "employment_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_hire_category_id_fkey"
            columns: ["hire_category_id"]
            isOneToOne: false
            referencedRelation: "hire_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "employee_compliance_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["employee_id"]
          },
          {
            foreignKeyName: "employees_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_document_matrix: {
        Row: {
          category_code: string | null
          current_due_on: string | null
          display_name: string | null
          document_code: string | null
          document_id: string | null
          employee_code: string | null
          employee_id: string | null
          obligation_id: string | null
          required_input: string | null
          risk_starts_on: string | null
          rule_status: string | null
          status_code: string | null
        }
        Relationships: []
      }
      employee_obligation_status: {
        Row: {
          applicability: string | null
          applicability_reason: string | null
          category_code: string | null
          category_name: string | null
          created_at: string | null
          current_due_on: string | null
          cycle_key: string | null
          cycle_kind: string | null
          document_code: string | null
          document_id: string | null
          document_name: string | null
          employee_code: string | null
          employee_id: string | null
          expires_on: string | null
          first_name: string | null
          follow_up_user_id: string | null
          has_verified_completion: boolean | null
          id: string | null
          initial_due_on: string | null
          initial_warning_on: string | null
          is_current: boolean | null
          last_name: string | null
          received_on: string | null
          renewal_due_on: string | null
          renewal_warning_on: string | null
          required_input: string | null
          resolution: string | null
          resolution_reason: string | null
          risk_starts_on: string | null
          rule_status: string | null
          rule_version_id: string | null
          signed_on: string | null
          status_code: string | null
          updated_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_obligations_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "document_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_obligations_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["document_id"]
          },
          {
            foreignKeyName: "employee_obligations_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_compliance_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_obligations_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["employee_id"]
          },
          {
            foreignKeyName: "employee_obligations_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_obligations_rule_version_id_document_id_fkey"
            columns: ["rule_version_id", "document_id"]
            isOneToOne: false
            referencedRelation: "document_rule_versions"
            referencedColumns: ["id", "document_id"]
          },
        ]
      }
      renewal_forecast: {
        Row: {
          applicability: string | null
          applicability_reason: string | null
          category_code: string | null
          category_name: string | null
          created_at: string | null
          current_due_on: string | null
          cycle_key: string | null
          cycle_kind: string | null
          document_code: string | null
          document_id: string | null
          document_name: string | null
          employee_code: string | null
          employee_id: string | null
          expires_on: string | null
          first_name: string | null
          follow_up_user_id: string | null
          has_verified_completion: boolean | null
          id: string | null
          initial_due_on: string | null
          initial_warning_on: string | null
          is_current: boolean | null
          last_name: string | null
          received_on: string | null
          renewal_due_on: string | null
          renewal_warning_on: string | null
          required_input: string | null
          resolution: string | null
          resolution_reason: string | null
          risk_starts_on: string | null
          rule_status: string | null
          rule_version_id: string | null
          signed_on: string | null
          status_code: string | null
          updated_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_obligations_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "document_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_obligations_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["document_id"]
          },
          {
            foreignKeyName: "employee_obligations_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_compliance_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_obligations_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["employee_id"]
          },
          {
            foreignKeyName: "employee_obligations_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_obligations_rule_version_id_document_id_fkey"
            columns: ["rule_version_id", "document_id"]
            isOneToOne: false
            referencedRelation: "document_rule_versions"
            referencedColumns: ["id", "document_id"]
          },
        ]
      }
      sent_reminder_history: {
        Row: {
          body_snapshot: Json | null
          id: string | null
          previous_digest_id: string | null
          recipient_id: string | null
          sender_email: string | null
          sent_at: string | null
          subject: string | null
        }
        Insert: {
          body_snapshot?: Json | null
          id?: string | null
          previous_digest_id?: string | null
          recipient_id?: string | null
          sender_email?: string | null
          sent_at?: string | null
          subject?: string | null
        }
        Update: {
          body_snapshot?: Json | null
          id?: string | null
          previous_digest_id?: string | null
          recipient_id?: string | null
          sender_email?: string | null
          sent_at?: string | null
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reminder_messages_previous_digest_id_fkey"
            columns: ["previous_digest_id"]
            isOneToOne: false
            referencedRelation: "reminder_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reminder_messages_previous_digest_id_fkey"
            columns: ["previous_digest_id"]
            isOneToOne: false
            referencedRelation: "sent_reminder_history"
            referencedColumns: ["id"]
          },
        ]
      }
      workbook_employee_summary: {
        Row: {
          applicable_count: number | null
          completed_count: number | null
          employee_id: string | null
          outstanding_count: number | null
          review_count: number | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_workbook_items_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_compliance_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_workbook_items_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["employee_id"]
          },
          {
            foreignKeyName: "employee_workbook_items_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      workbook_item_status: {
        Row: {
          category: string | null
          category_code: string | null
          category_name: string | null
          current_due_on: string | null
          document_id: string | null
          document_name: string | null
          employee_code: string | null
          employee_id: string | null
          first_name: string | null
          id: string | null
          initial_due: Json | null
          label: string | null
          last_name: string | null
          notes: Json | null
          received: Json | null
          received_mark: string | null
          received_on: string | null
          renewal_due: Json | null
          renewal_period: Json | null
          required_input: string | null
          rule_status: string | null
          source_row: number | null
          status_code: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_workbook_items_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "document_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_workbook_items_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["document_id"]
          },
          {
            foreignKeyName: "employee_workbook_items_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_compliance_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_workbook_items_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employee_document_matrix"
            referencedColumns: ["employee_id"]
          },
          {
            foreignKeyName: "employee_workbook_items_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      add_missing_employee_requirements: {
        Args: { p_employee?: string }
        Returns: number
      }
      create_document_definition: {
        Args: { p_category: string; p_input?: string; p_name: string }
        Returns: string
      }
      current_app_access: {
        Args: never
        Returns: {
          email: string
          role: string
        }[]
      }
      get_dashboard_overview: {
        Args: {
          p_cohort_code?: string
          p_hire_code?: string
          p_risk_days?: number
          p_status?: string
        }
        Returns: Json
      }
      get_dashboard_snapshot: {
        Args: {
          p_band?: string
          p_cohort_code?: string
          p_hire_code?: string
          p_risk_days?: number
          p_search?: string
          p_status?: string
        }
        Returns: Json
      }
      get_page_access: { Args: never; Returns: Json }
      list_app_user_details: { Args: never; Returns: Json }
      list_app_users: {
        Args: never
        Returns: {
          active: boolean
          email: string
          role: string
        }[]
      }
      list_compliance_rows: {
        Args: {
          p_band?: string
          p_category?: string
          p_cohort_code?: string
          p_desc?: boolean
          p_hire_code?: string
          p_item_state?: string
          p_kind?: string
          p_page?: number
          p_page_size?: number
          p_risk_days?: number
          p_search?: string
          p_sort?: string
          p_status?: string
        }
        Returns: Json
      }
      provision_app_access: {
        Args: {
          actor_id: string
          target_active: boolean
          target_email: string
          target_role: string
        }
        Returns: undefined
      }
      provision_named_user: {
        Args: {
          actor_id: string
          p_first: string
          p_last: string
          target_active: boolean
          target_email: string
          target_role: string
        }
        Returns: undefined
      }
      provision_user_settings: {
        Args: {
          actor_id: string
          p_first: string
          p_last: string
          pages: Json
          target_active: boolean
          target_email: string
          target_role: string
        }
        Returns: undefined
      }
      save_document_rule_draft: {
        Args: { p_document: string; p_values: Json }
        Returns: number
      }
      save_document_template: {
        Args: {
          p_body: string
          p_document: string
          p_label: string
          p_template?: string
        }
        Returns: string
      }
      update_employee_profile: {
        Args: {
          p_credential_id?: string
          p_degree?: string
          p_first: string
          p_id: string
          p_job: string
          p_last: string
          p_school?: string
          p_start: string
        }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
