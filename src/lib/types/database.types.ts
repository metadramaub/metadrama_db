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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      afirmaciones_fuentes_metricas: {
        Row: {
          afirmacion_id: string
          arquitectura_id: string | null
          confianza: string | null
          created_at: string
          created_by: string | null
          esquema_metrico_id: string | null
          esquema_rima_id: string | null
          forma_id: string | null
          fuente_id: string
          localizador: string | null
          rasgo_id: string | null
          resumen: string | null
          tradicion_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          afirmacion_id?: string
          arquitectura_id?: string | null
          confianza?: string | null
          created_at?: string
          created_by?: string | null
          esquema_metrico_id?: string | null
          esquema_rima_id?: string | null
          forma_id?: string | null
          fuente_id: string
          localizador?: string | null
          rasgo_id?: string | null
          resumen?: string | null
          tradicion_id?: string | null
          updated_at?: string
        }
        Update: {
          afirmacion_id?: string
          arquitectura_id?: string | null
          confianza?: string | null
          created_at?: string
          created_by?: string | null
          esquema_metrico_id?: string | null
          esquema_rima_id?: string | null
          forma_id?: string | null
          fuente_id?: string
          localizador?: string | null
          rasgo_id?: string | null
          resumen?: string | null
          tradicion_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "afirmaciones_fuentes_metricas_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_forma"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "afirmaciones_fuentes_metricas_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_reglas_longitud"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "afirmaciones_fuentes_metricas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "afirmaciones_fuentes_metricas_esquema_metrico_id_fkey"
            columns: ["esquema_metrico_id"]
            isOneToOne: false
            referencedRelation: "esquemas_metricos"
            referencedColumns: ["esquema_metrico_id"]
          },
          {
            foreignKeyName: "afirmaciones_fuentes_metricas_esquema_rima_id_fkey"
            columns: ["esquema_rima_id"]
            isOneToOne: false
            referencedRelation: "esquemas_rima"
            referencedColumns: ["esquema_rima_id"]
          },
          {
            foreignKeyName: "afirmaciones_fuentes_metricas_forma_id_fkey"
            columns: ["forma_id"]
            isOneToOne: false
            referencedRelation: "formas_metricas"
            referencedColumns: ["forma_id"]
          },
          {
            foreignKeyName: "afirmaciones_fuentes_metricas_forma_id_fkey"
            columns: ["forma_id"]
            isOneToOne: false
            referencedRelation: "propuesta_metrica_secuencia"
            referencedColumns: ["forma_propuesta_id"]
          },
          {
            foreignKeyName: "afirmaciones_fuentes_metricas_fuente_id_fkey"
            columns: ["fuente_id"]
            isOneToOne: false
            referencedRelation: "fuentes_metricas"
            referencedColumns: ["fuente_id"]
          },
          {
            foreignKeyName: "afirmaciones_fuentes_metricas_rasgo_id_fkey"
            columns: ["rasgo_id"]
            isOneToOne: false
            referencedRelation: "rasgos_metricos"
            referencedColumns: ["rasgo_id"]
          },
          {
            foreignKeyName: "afirmaciones_fuentes_metricas_tradicion_id_fkey"
            columns: ["tradicion_id"]
            isOneToOne: false
            referencedRelation: "tradiciones_metricas"
            referencedColumns: ["tradicion_id"]
          },
        ]
      }
      anotacion_desviaciones: {
        Row: {
          anotacion_id: string
          arquitectura_del_tramo_id: string | null
          created_at: string
          desviacion_id: string
          dimension: string
          esquema_rima_del_tramo_id: string | null
          esquema_rima_observado_id: string | null
          metro_observado_id: string | null
          notacion_rima_del_tramo: string | null
          notacion_rima_observada: string | null
          observaciones: string | null
          posiciones_del_patron: number[] | null
          realizacion_id: string | null
          relacion_norma: string
          repeticion_observada_id: string | null
          rima_del_tramo_heredada: boolean
          seccion_observada_id: string | null
          tratamiento_extension: string | null
          updated_at: string
          v_fin: number
          v_ini: number
          valor_rasgo_observado_id: string | null
          versos_adicionales: Json | null
        }
        ComputedFields: never
        Insert: {
          anotacion_id: string
          arquitectura_del_tramo_id?: string | null
          created_at?: string
          desviacion_id?: string
          dimension: string
          esquema_rima_del_tramo_id?: string | null
          esquema_rima_observado_id?: string | null
          metro_observado_id?: string | null
          notacion_rima_del_tramo?: string | null
          notacion_rima_observada?: string | null
          observaciones?: string | null
          posiciones_del_patron?: number[] | null
          realizacion_id?: string | null
          relacion_norma: string
          repeticion_observada_id?: string | null
          rima_del_tramo_heredada?: boolean
          seccion_observada_id?: string | null
          tratamiento_extension?: string | null
          updated_at?: string
          v_fin: number
          v_ini: number
          valor_rasgo_observado_id?: string | null
          versos_adicionales?: Json | null
        }
        Update: {
          anotacion_id?: string
          arquitectura_del_tramo_id?: string | null
          created_at?: string
          desviacion_id?: string
          dimension?: string
          esquema_rima_del_tramo_id?: string | null
          esquema_rima_observado_id?: string | null
          metro_observado_id?: string | null
          notacion_rima_del_tramo?: string | null
          notacion_rima_observada?: string | null
          observaciones?: string | null
          posiciones_del_patron?: number[] | null
          realizacion_id?: string | null
          relacion_norma?: string
          repeticion_observada_id?: string | null
          rima_del_tramo_heredada?: boolean
          seccion_observada_id?: string | null
          tratamiento_extension?: string | null
          updated_at?: string
          v_fin?: number
          v_ini?: number
          valor_rasgo_observado_id?: string | null
          versos_adicionales?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "anotacion_desviaciones_anotacion_id_fkey"
            columns: ["anotacion_id"]
            isOneToOne: false
            referencedRelation: "anotaciones_metricas"
            referencedColumns: ["anotacion_id"]
          },
          {
            foreignKeyName: "anotacion_desviaciones_arquitectura_del_tramo_id_fkey"
            columns: ["arquitectura_del_tramo_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_forma"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "anotacion_desviaciones_arquitectura_del_tramo_id_fkey"
            columns: ["arquitectura_del_tramo_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_reglas_longitud"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "anotacion_desviaciones_esquema_rima_del_tramo_id_fkey"
            columns: ["esquema_rima_del_tramo_id"]
            isOneToOne: false
            referencedRelation: "esquemas_rima"
            referencedColumns: ["esquema_rima_id"]
          },
          {
            foreignKeyName: "anotacion_desviaciones_esquema_rima_observado_id_fkey"
            columns: ["esquema_rima_observado_id"]
            isOneToOne: false
            referencedRelation: "esquemas_rima"
            referencedColumns: ["esquema_rima_id"]
          },
          {
            foreignKeyName: "anotacion_desviaciones_metro_observado_id_fkey"
            columns: ["metro_observado_id"]
            isOneToOne: false
            referencedRelation: "metros"
            referencedColumns: ["metro_id"]
          },
          {
            foreignKeyName: "anotacion_desviaciones_realizacion_id_fkey"
            columns: ["realizacion_id"]
            isOneToOne: false
            referencedRelation: "anotacion_realizaciones"
            referencedColumns: ["realizacion_id"]
          },
          {
            foreignKeyName: "anotacion_desviaciones_repeticion_observada_id_fkey"
            columns: ["repeticion_observada_id"]
            isOneToOne: false
            referencedRelation: "repeticiones_metricas"
            referencedColumns: ["repeticion_id"]
          },
          {
            foreignKeyName: "anotacion_desviaciones_seccion_observada_id_fkey"
            columns: ["seccion_observada_id"]
            isOneToOne: false
            referencedRelation: "estructuras_secciones"
            referencedColumns: ["seccion_id"]
          },
          {
            foreignKeyName: "anotacion_desviaciones_valor_rasgo_observado_id_fkey"
            columns: ["valor_rasgo_observado_id"]
            isOneToOne: false
            referencedRelation: "rasgo_valores"
            referencedColumns: ["valor_id"]
          },
        ]
      }
      anotacion_elecciones: {
        Row: {
          anotacion_id: string
          created_at: string
          dimension: string
          eleccion_id: string
          esquema_metrico_id: string | null
          esquema_rima_id: string | null
          metro_id: string | null
          observaciones: string | null
          posicion_unidad: number | null
          realizacion_id: string | null
          repeticion_id: string | null
          seccion_id: string | null
          seccion_tratada_id: string | null
          valor_rasgo_id: string | null
          valor_texto: string | null
          variedad_id: string | null
          firma_de_eleccion: string | null
        }
        ComputedFields: "firma_de_eleccion"
        Insert: {
          anotacion_id: string
          created_at?: string
          dimension: string
          eleccion_id?: string
          esquema_metrico_id?: string | null
          esquema_rima_id?: string | null
          metro_id?: string | null
          observaciones?: string | null
          posicion_unidad?: number | null
          realizacion_id?: string | null
          repeticion_id?: string | null
          seccion_id?: string | null
          seccion_tratada_id?: string | null
          valor_rasgo_id?: string | null
          valor_texto?: string | null
          variedad_id?: string | null
        }
        Update: {
          anotacion_id?: string
          created_at?: string
          dimension?: string
          eleccion_id?: string
          esquema_metrico_id?: string | null
          esquema_rima_id?: string | null
          metro_id?: string | null
          observaciones?: string | null
          posicion_unidad?: number | null
          realizacion_id?: string | null
          repeticion_id?: string | null
          seccion_id?: string | null
          seccion_tratada_id?: string | null
          valor_rasgo_id?: string | null
          valor_texto?: string | null
          variedad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "anotacion_elecciones_anotacion_id_fkey"
            columns: ["anotacion_id"]
            isOneToOne: false
            referencedRelation: "anotaciones_metricas"
            referencedColumns: ["anotacion_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_esquema_metrico_id_fkey"
            columns: ["esquema_metrico_id"]
            isOneToOne: false
            referencedRelation: "esquemas_metricos"
            referencedColumns: ["esquema_metrico_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_esquema_rima_id_fkey"
            columns: ["esquema_rima_id"]
            isOneToOne: false
            referencedRelation: "esquemas_rima"
            referencedColumns: ["esquema_rima_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_metro_id_fkey"
            columns: ["metro_id"]
            isOneToOne: false
            referencedRelation: "metros"
            referencedColumns: ["metro_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_realizacion_id_fkey"
            columns: ["realizacion_id"]
            isOneToOne: false
            referencedRelation: "anotacion_realizaciones"
            referencedColumns: ["realizacion_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_repeticion_id_fkey"
            columns: ["repeticion_id"]
            isOneToOne: false
            referencedRelation: "repeticiones_metricas"
            referencedColumns: ["repeticion_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_seccion_id_fkey"
            columns: ["seccion_id"]
            isOneToOne: false
            referencedRelation: "estructuras_secciones"
            referencedColumns: ["seccion_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_seccion_tratada_id_fkey"
            columns: ["seccion_tratada_id"]
            isOneToOne: false
            referencedRelation: "estructuras_secciones"
            referencedColumns: ["seccion_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_valor_rasgo_id_fkey"
            columns: ["valor_rasgo_id"]
            isOneToOne: false
            referencedRelation: "rasgo_valores"
            referencedColumns: ["valor_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_variedad_id_fkey"
            columns: ["variedad_id"]
            isOneToOne: false
            referencedRelation: "variedades_arquitectura"
            referencedColumns: ["variedad_id"]
          },
        ]
      }
      anotacion_escenarios_prueba: {
        Row: {
          created_at: string
          created_by: string
          descripcion: string | null
          escenario_id: string
          nombre: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          descripcion?: string | null
          escenario_id?: string
          nombre: string
          updated_at?: string
          updated_by?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          descripcion?: string | null
          escenario_id?: string
          nombre?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "anotacion_escenarios_prueba_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anotacion_escenarios_prueba_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
        ]
      }
      anotacion_realizaciones: {
        Row: {
          anotacion_id: string
          arquitectura_id: string | null
          created_at: string
          etiqueta: string | null
          observaciones: string | null
          orden: number
          realizacion_id: string
          realizacion_padre_id: string | null
          seccion_id: string | null
          updated_at: string
          v_fin: number
          v_ini: number
        }
        ComputedFields: never
        Insert: {
          anotacion_id: string
          arquitectura_id?: string | null
          created_at?: string
          etiqueta?: string | null
          observaciones?: string | null
          orden: number
          realizacion_id: string
          realizacion_padre_id?: string | null
          seccion_id?: string | null
          updated_at?: string
          v_fin: number
          v_ini: number
        }
        Update: {
          anotacion_id?: string
          arquitectura_id?: string | null
          created_at?: string
          etiqueta?: string | null
          observaciones?: string | null
          orden?: number
          realizacion_id?: string
          realizacion_padre_id?: string | null
          seccion_id?: string | null
          updated_at?: string
          v_fin?: number
          v_ini?: number
        }
        Relationships: [
          {
            foreignKeyName: "anotacion_realizaciones_anotacion_id_fkey"
            columns: ["anotacion_id"]
            isOneToOne: false
            referencedRelation: "anotaciones_metricas"
            referencedColumns: ["anotacion_id"]
          },
          {
            foreignKeyName: "anotacion_realizaciones_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_forma"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "anotacion_realizaciones_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_reglas_longitud"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "anotacion_realizaciones_realizacion_padre_id_fkey"
            columns: ["realizacion_padre_id"]
            isOneToOne: false
            referencedRelation: "anotacion_realizaciones"
            referencedColumns: ["realizacion_id"]
          },
          {
            foreignKeyName: "anotacion_realizaciones_seccion_id_fkey"
            columns: ["seccion_id"]
            isOneToOne: false
            referencedRelation: "estructuras_secciones"
            referencedColumns: ["seccion_id"]
          },
        ]
      }
      anotaciones_metricas: {
        Row: {
          anotacion_id: string
          arquitectura_id: string | null
          created_at: string
          created_by: string
          escenario_id: string | null
          final_acentual_predominante: string | null
          forma_id: string
          observaciones: string | null
          orden: number
          secuencia_id: string | null
          updated_at: string
          updated_by: string
          v_fin: number
          v_ini: number
        }
        ComputedFields: never
        Insert: {
          anotacion_id?: string
          arquitectura_id?: string | null
          created_at?: string
          created_by?: string
          escenario_id?: string | null
          final_acentual_predominante?: string | null
          forma_id: string
          observaciones?: string | null
          orden?: number
          secuencia_id?: string | null
          updated_at?: string
          updated_by?: string
          v_fin: number
          v_ini: number
        }
        Update: {
          anotacion_id?: string
          arquitectura_id?: string | null
          created_at?: string
          created_by?: string
          escenario_id?: string | null
          final_acentual_predominante?: string | null
          forma_id?: string
          observaciones?: string | null
          orden?: number
          secuencia_id?: string | null
          updated_at?: string
          updated_by?: string
          v_fin?: number
          v_ini?: number
        }
        Relationships: [
          {
            foreignKeyName: "anotaciones_metricas_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_forma"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "anotaciones_metricas_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_reglas_longitud"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "anotaciones_metricas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "anotaciones_metricas_escenario_id_fkey"
            columns: ["escenario_id"]
            isOneToOne: false
            referencedRelation: "anotacion_escenarios_prueba"
            referencedColumns: ["escenario_id"]
          },
          {
            foreignKeyName: "anotaciones_metricas_forma_id_fkey"
            columns: ["forma_id"]
            isOneToOne: false
            referencedRelation: "formas_metricas"
            referencedColumns: ["forma_id"]
          },
          {
            foreignKeyName: "anotaciones_metricas_forma_id_fkey"
            columns: ["forma_id"]
            isOneToOne: false
            referencedRelation: "propuesta_metrica_secuencia"
            referencedColumns: ["forma_propuesta_id"]
          },
          {
            foreignKeyName: "anotaciones_metricas_secuencia_id_fkey"
            columns: ["secuencia_id"]
            isOneToOne: false
            referencedRelation: "propuesta_metrica_secuencia"
            referencedColumns: ["secuencia_id"]
          },
          {
            foreignKeyName: "anotaciones_metricas_secuencia_id_fkey"
            columns: ["secuencia_id"]
            isOneToOne: false
            referencedRelation: "secuencias_metricas"
            referencedColumns: ["secuencia_id"]
          },
          {
            foreignKeyName: "anotaciones_metricas_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
        ]
      }
      arquitectura_rasgos: {
        Row: {
          arquitectura_id: string
          created_at: string
          modalidad: string
          nota: string | null
          posiciones_max: number | null
          rasgo_id: string
          updated_at: string
          valor_id: string | null
        }
        ComputedFields: never
        Insert: {
          arquitectura_id: string
          created_at?: string
          modalidad?: string
          nota?: string | null
          posiciones_max?: number | null
          rasgo_id: string
          updated_at?: string
          valor_id?: string | null
        }
        Update: {
          arquitectura_id?: string
          created_at?: string
          modalidad?: string
          nota?: string | null
          posiciones_max?: number | null
          rasgo_id?: string
          updated_at?: string
          valor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "arquitectura_rasgos_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_forma"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "arquitectura_rasgos_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_reglas_longitud"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "arquitectura_rasgos_rasgo_id_fkey"
            columns: ["rasgo_id"]
            isOneToOne: false
            referencedRelation: "rasgos_metricos"
            referencedColumns: ["rasgo_id"]
          },
          {
            foreignKeyName: "arquitectura_rasgos_valor_id_fkey"
            columns: ["valor_id"]
            isOneToOne: false
            referencedRelation: "rasgo_valores"
            referencedColumns: ["valor_id"]
          },
        ]
      }
      arquitecturas_forma: {
        Row: {
          activo: boolean
          arquitectura_id: string
          created_at: string
          created_by: string | null
          demarcable: boolean
          descripcion: string | null
          forma_id: string
          intercalable: boolean
          modalidad: string
          nombre: string
          orden: number | null
          origen_termino_id: string | null
          principal: boolean
          slug: string
          tipo_rima_id: string | null
          unidad_versos_max: number | null
          unidad_versos_min: number | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          arquitectura_id?: string
          created_at?: string
          created_by?: string | null
          demarcable?: boolean
          descripcion?: string | null
          forma_id: string
          intercalable?: boolean
          modalidad?: string
          nombre: string
          orden?: number | null
          origen_termino_id?: string | null
          principal?: boolean
          slug: string
          tipo_rima_id?: string | null
          unidad_versos_max?: number | null
          unidad_versos_min?: number | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          activo?: boolean
          arquitectura_id?: string
          created_at?: string
          created_by?: string | null
          demarcable?: boolean
          descripcion?: string | null
          forma_id?: string
          intercalable?: boolean
          modalidad?: string
          nombre?: string
          orden?: number | null
          origen_termino_id?: string | null
          principal?: boolean
          slug?: string
          tipo_rima_id?: string | null
          unidad_versos_max?: number | null
          unidad_versos_min?: number | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "arquitecturas_forma_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "arquitecturas_forma_forma_id_fkey"
            columns: ["forma_id"]
            isOneToOne: false
            referencedRelation: "formas_metricas"
            referencedColumns: ["forma_id"]
          },
          {
            foreignKeyName: "arquitecturas_forma_forma_id_fkey"
            columns: ["forma_id"]
            isOneToOne: false
            referencedRelation: "propuesta_metrica_secuencia"
            referencedColumns: ["forma_propuesta_id"]
          },
          {
            foreignKeyName: "arquitecturas_forma_origen_termino_id_fkey"
            columns: ["origen_termino_id"]
            isOneToOne: true
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "arquitecturas_forma_tipo_rima_id_fkey"
            columns: ["tipo_rima_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "arquitecturas_forma_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
        ]
      }
      artefactos_publicos: {
        Row: {
          alcance: string
          clave: string
          contenido_cambiado_en: string
          entidad_id: string | null
          generado_en: string
          payload: NonNullable<Json>
          sucio: boolean
          tipo: string
          version_esquema: number
        }
        ComputedFields: never
        Insert: {
          alcance?: string
          clave: string
          contenido_cambiado_en?: string
          entidad_id?: string | null
          generado_en?: string
          payload: NonNullable<Json>
          sucio?: boolean
          tipo: string
          version_esquema: number
        }
        Update: {
          alcance?: string
          clave?: string
          contenido_cambiado_en?: string
          entidad_id?: string | null
          generado_en?: string
          payload?: NonNullable<Json>
          sucio?: boolean
          tipo?: string
          version_esquema?: number
        }
        Relationships: []
      }
      asignaciones_historial: {
        Row: {
          antes: NonNullable<Json>
          cambio_id: string
          created_at: string
          despues: NonNullable<Json>
          lote_id: string
          obra_id: string
          operacion: string
          realizado_por: string
        }
        ComputedFields: never
        Insert: {
          antes: NonNullable<Json>
          cambio_id?: string
          created_at?: string
          despues: NonNullable<Json>
          lote_id: string
          obra_id: string
          operacion: string
          realizado_por: string
        }
        Update: {
          antes?: NonNullable<Json>
          cambio_id?: string
          created_at?: string
          despues?: NonNullable<Json>
          lote_id?: string
          obra_id?: string
          operacion?: string
          realizado_por?: string
        }
        Relationships: [
          {
            foreignKeyName: "asignaciones_historial_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "asignaciones_historial_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "asignaciones_historial_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "asignaciones_historial_realizado_por_fkey"
            columns: ["realizado_por"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
        ]
      }
      atribucion_autores: {
        Row: {
          atribucion_id: string
          autor_id: string
          created_at: string
          orden: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atribucion_id: string
          autor_id: string
          created_at?: string
          orden?: number | null
          updated_at?: string
        }
        Update: {
          atribucion_id?: string
          autor_id?: string
          created_at?: string
          orden?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "atribucion_autores_atribucion_id_fkey"
            columns: ["atribucion_id"]
            isOneToOne: false
            referencedRelation: "atribuciones"
            referencedColumns: ["atribucion_id"]
          },
          {
            foreignKeyName: "atribucion_autores_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "autores"
            referencedColumns: ["autor_id"]
          },
        ]
      }
      atribucion_evidencias: {
        Row: {
          atribucion_evidencia_id: string
          atribucion_id: string
          created_at: string
          fuente_autoria: string | null
          orden: number | null
          tipo_atribucion_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atribucion_evidencia_id?: string
          atribucion_id: string
          created_at?: string
          fuente_autoria?: string | null
          orden?: number | null
          tipo_atribucion_id: string
          updated_at?: string
        }
        Update: {
          atribucion_evidencia_id?: string
          atribucion_id?: string
          created_at?: string
          fuente_autoria?: string | null
          orden?: number | null
          tipo_atribucion_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "atribucion_evidencias_atribucion_id_fkey"
            columns: ["atribucion_id"]
            isOneToOne: false
            referencedRelation: "atribuciones"
            referencedColumns: ["atribucion_id"]
          },
          {
            foreignKeyName: "atribucion_evidencias_tipo_atribucion_id_fkey"
            columns: ["tipo_atribucion_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
        ]
      }
      atribuciones: {
        Row: {
          atribucion_id: string
          composicion_autoria_id: string | null
          created_at: string
          fuente_autoria: string | null
          grupo_atribucion_id: string | null
          jornada_id: string | null
          modalidad_atribucion_id: string
          obra_id: string | null
          perfil_metrico: boolean
          tipo_atribucion_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atribucion_id?: string
          composicion_autoria_id?: string | null
          created_at?: string
          fuente_autoria?: string | null
          grupo_atribucion_id?: string | null
          jornada_id?: string | null
          modalidad_atribucion_id: string
          obra_id?: string | null
          perfil_metrico?: boolean
          tipo_atribucion_id: string
          updated_at?: string
        }
        Update: {
          atribucion_id?: string
          composicion_autoria_id?: string | null
          created_at?: string
          fuente_autoria?: string | null
          grupo_atribucion_id?: string | null
          jornada_id?: string | null
          modalidad_atribucion_id?: string
          obra_id?: string | null
          perfil_metrico?: boolean
          tipo_atribucion_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "atribuciones_composicion_autoria_id_fkey"
            columns: ["composicion_autoria_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "atribuciones_grupo_atribucion_id_fkey"
            columns: ["grupo_atribucion_id"]
            isOneToOne: false
            referencedRelation: "grupos_atribucion"
            referencedColumns: ["grupo_atribucion_id"]
          },
          {
            foreignKeyName: "atribuciones_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "cuadros_estructura"
            referencedColumns: ["jornada_id"]
          },
          {
            foreignKeyName: "atribuciones_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "jornadas"
            referencedColumns: ["jornada_id"]
          },
          {
            foreignKeyName: "atribuciones_modalidad_atribucion_id_fkey"
            columns: ["modalidad_atribucion_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "atribuciones_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "atribuciones_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "atribuciones_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "atribuciones_tipo_atribucion_id_fkey"
            columns: ["tipo_atribucion_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
        ]
      }
      autores: {
        Row: {
          autor_id: string
          bnedatos_id: string | null
          created_at: string
          nombre_completo: string
          nombre_normalizado: string | null
          slug: string
          updated_at: string
          variantes_nombre: string[] | null
          viaf_id: string | null
          wikidata_id: string | null
        }
        ComputedFields: never
        Insert: {
          autor_id?: string
          bnedatos_id?: string | null
          created_at?: string
          nombre_completo: string
          nombre_normalizado?: string | null
          slug?: string
          updated_at?: string
          variantes_nombre?: string[] | null
          viaf_id?: string | null
          wikidata_id?: string | null
        }
        Update: {
          autor_id?: string
          bnedatos_id?: string | null
          created_at?: string
          nombre_completo?: string
          nombre_normalizado?: string | null
          slug?: string
          updated_at?: string
          variantes_nombre?: string[] | null
          viaf_id?: string | null
          wikidata_id?: string | null
        }
        Relationships: []
      }
      autores_resumen: {
        Row: {
          actualizado_en: string
          alcance: string
          autor_id: string
          metrica_sucia: boolean
          n_jornadas_sueltas: number
          n_obras_completas: number
          numero_efectivo_formas_agregado: number | null
          numero_efectivo_formas_medio: number | null
          perfil_formas: NonNullable<Json>
          perfil_formas_hijos: NonNullable<Json>
          total_versos_autor: number
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          alcance: string
          autor_id: string
          metrica_sucia?: boolean
          n_jornadas_sueltas?: number
          n_obras_completas?: number
          numero_efectivo_formas_agregado?: number | null
          numero_efectivo_formas_medio?: number | null
          perfil_formas?: NonNullable<Json>
          perfil_formas_hijos?: NonNullable<Json>
          total_versos_autor?: number
        }
        Update: {
          actualizado_en?: string
          alcance?: string
          autor_id?: string
          metrica_sucia?: boolean
          n_jornadas_sueltas?: number
          n_obras_completas?: number
          numero_efectivo_formas_agregado?: number | null
          numero_efectivo_formas_medio?: number | null
          perfil_formas?: NonNullable<Json>
          perfil_formas_hijos?: NonNullable<Json>
          total_versos_autor?: number
        }
        Relationships: [
          {
            foreignKeyName: "autores_resumen_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "autores"
            referencedColumns: ["autor_id"]
          },
        ]
      }
      catalogo_metrico_estado: {
        Row: {
          actualizado_en: string
          actualizado_por: string | null
          id: boolean
          modelo_version: number
          revision: number
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          actualizado_por?: string | null
          id?: boolean
          modelo_version?: number
          revision?: number
        }
        Update: {
          actualizado_en?: string
          actualizado_por?: string | null
          id?: boolean
          modelo_version?: number
          revision?: number
        }
        Relationships: [
          {
            foreignKeyName: "catalogo_metrico_estado_actualizado_por_fkey"
            columns: ["actualizado_por"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
        ]
      }
      comentarios_internos: {
        Row: {
          comentario: string
          comentario_id: string
          created_at: string
          cuadro_id: string | null
          jornada_id: string | null
          obra_id: string
          publicado_at: string | null
          publicado_por: string | null
          seccion: string | null
          secuencia_id: string | null
          tipo_comentario_id: string
          updated_at: string
          user_id: string
          visible_publico: boolean
        }
        ComputedFields: never
        Insert: {
          comentario: string
          comentario_id?: string
          created_at?: string
          cuadro_id?: string | null
          jornada_id?: string | null
          obra_id: string
          publicado_at?: string | null
          publicado_por?: string | null
          seccion?: string | null
          secuencia_id?: string | null
          tipo_comentario_id: string
          updated_at?: string
          user_id: string
          visible_publico?: boolean
        }
        Update: {
          comentario?: string
          comentario_id?: string
          created_at?: string
          cuadro_id?: string | null
          jornada_id?: string | null
          obra_id?: string
          publicado_at?: string | null
          publicado_por?: string | null
          seccion?: string | null
          secuencia_id?: string | null
          tipo_comentario_id?: string
          updated_at?: string
          user_id?: string
          visible_publico?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "comentarios_internos_cuadro_id_fkey"
            columns: ["cuadro_id"]
            isOneToOne: false
            referencedRelation: "cuadros"
            referencedColumns: ["cuadro_id"]
          },
          {
            foreignKeyName: "comentarios_internos_cuadro_id_fkey"
            columns: ["cuadro_id"]
            isOneToOne: false
            referencedRelation: "cuadros_estructura"
            referencedColumns: ["cuadro_id"]
          },
          {
            foreignKeyName: "comentarios_internos_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "cuadros_estructura"
            referencedColumns: ["jornada_id"]
          },
          {
            foreignKeyName: "comentarios_internos_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "jornadas"
            referencedColumns: ["jornada_id"]
          },
          {
            foreignKeyName: "comentarios_internos_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "comentarios_internos_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "comentarios_internos_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "comentarios_internos_publicado_por_fkey"
            columns: ["publicado_por"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "comentarios_internos_secuencia_id_fkey"
            columns: ["secuencia_id"]
            isOneToOne: false
            referencedRelation: "propuesta_metrica_secuencia"
            referencedColumns: ["secuencia_id"]
          },
          {
            foreignKeyName: "comentarios_internos_secuencia_id_fkey"
            columns: ["secuencia_id"]
            isOneToOne: false
            referencedRelation: "secuencias_metricas"
            referencedColumns: ["secuencia_id"]
          },
          {
            foreignKeyName: "comentarios_internos_tipo_comentario_id_fkey"
            columns: ["tipo_comentario_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "comentarios_internos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "fk_usuario"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
        ]
      }
      corpus: {
        Row: {
          activo: boolean
          codigo: string
          corpus_id: string
          created_at: string
          descripcion: string | null
          nombre: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          codigo: string
          corpus_id?: string
          created_at?: string
          descripcion?: string | null
          nombre: string
        }
        Update: {
          activo?: boolean
          codigo?: string
          corpus_id?: string
          created_at?: string
          descripcion?: string | null
          nombre?: string
        }
        Relationships: []
      }
      correspondencias_importador: {
        Row: {
          arquitectura: string | null
          creado_en: string
          creado_por: string
          forma: string
          id: string
          literal: string
          procedencia: NonNullable<Json>
          revisado_en: string | null
          revisado_por: string | null
        }
        ComputedFields: never
        Insert: {
          arquitectura?: string | null
          creado_en?: string
          creado_por?: string
          forma: string
          id?: string
          literal: string
          procedencia: NonNullable<Json>
          revisado_en?: string | null
          revisado_por?: string | null
        }
        Update: {
          arquitectura?: string | null
          creado_en?: string
          creado_por?: string
          forma?: string
          id?: string
          literal?: string
          procedencia?: NonNullable<Json>
          revisado_en?: string | null
          revisado_por?: string | null
        }
        Relationships: []
      }
      cuadros: {
        Row: {
          created_at: string
          cuadro_id: string
          obra_id: string
          updated_at: string
          v_fin: number
          v_ini: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cuadro_id?: string
          obra_id: string
          updated_at?: string
          v_fin: number
          v_ini: number
        }
        Update: {
          created_at?: string
          cuadro_id?: string
          obra_id?: string
          updated_at?: string
          v_fin?: number
          v_ini?: number
        }
        Relationships: [
          {
            foreignKeyName: "cuadros_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "cuadros_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "cuadros_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
        ]
      }
      dashboard_activity_state: {
        Row: {
          created_at: string
          last_seen_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          last_seen_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          last_seen_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dashboard_activity_state_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
        ]
      }
      denominaciones_metricas: {
        Row: {
          alias_id: string
          arquitectura_id: string | null
          created_at: string
          esquema_metrico_id: string | null
          esquema_rima_id: string | null
          forma_id: string | null
          fuente_id: string | null
          idioma: string | null
          nombre: string
          origen_termino_id: string | null
          preferente: boolean
          rasgo_id: string | null
          repeticion_id: string | null
          seccion_id: string | null
          slug_normalizado: string
          updated_at: string
          variedad_id: string | null
        }
        ComputedFields: never
        Insert: {
          alias_id?: string
          arquitectura_id?: string | null
          created_at?: string
          esquema_metrico_id?: string | null
          esquema_rima_id?: string | null
          forma_id?: string | null
          fuente_id?: string | null
          idioma?: string | null
          nombre: string
          origen_termino_id?: string | null
          preferente?: boolean
          rasgo_id?: string | null
          repeticion_id?: string | null
          seccion_id?: string | null
          slug_normalizado: string
          updated_at?: string
          variedad_id?: string | null
        }
        Update: {
          alias_id?: string
          arquitectura_id?: string | null
          created_at?: string
          esquema_metrico_id?: string | null
          esquema_rima_id?: string | null
          forma_id?: string | null
          fuente_id?: string | null
          idioma?: string | null
          nombre?: string
          origen_termino_id?: string | null
          preferente?: boolean
          rasgo_id?: string | null
          repeticion_id?: string | null
          seccion_id?: string | null
          slug_normalizado?: string
          updated_at?: string
          variedad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "denominaciones_metricas_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_forma"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "denominaciones_metricas_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_reglas_longitud"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "denominaciones_metricas_esquema_metrico_id_fkey"
            columns: ["esquema_metrico_id"]
            isOneToOne: false
            referencedRelation: "esquemas_metricos"
            referencedColumns: ["esquema_metrico_id"]
          },
          {
            foreignKeyName: "denominaciones_metricas_esquema_rima_id_fkey"
            columns: ["esquema_rima_id"]
            isOneToOne: false
            referencedRelation: "esquemas_rima"
            referencedColumns: ["esquema_rima_id"]
          },
          {
            foreignKeyName: "denominaciones_metricas_forma_id_fkey"
            columns: ["forma_id"]
            isOneToOne: false
            referencedRelation: "formas_metricas"
            referencedColumns: ["forma_id"]
          },
          {
            foreignKeyName: "denominaciones_metricas_forma_id_fkey"
            columns: ["forma_id"]
            isOneToOne: false
            referencedRelation: "propuesta_metrica_secuencia"
            referencedColumns: ["forma_propuesta_id"]
          },
          {
            foreignKeyName: "denominaciones_metricas_fuente_id_fkey"
            columns: ["fuente_id"]
            isOneToOne: false
            referencedRelation: "fuentes_metricas"
            referencedColumns: ["fuente_id"]
          },
          {
            foreignKeyName: "denominaciones_metricas_origen_termino_id_fkey"
            columns: ["origen_termino_id"]
            isOneToOne: true
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "denominaciones_metricas_rasgo_id_fkey"
            columns: ["rasgo_id"]
            isOneToOne: false
            referencedRelation: "rasgos_metricos"
            referencedColumns: ["rasgo_id"]
          },
          {
            foreignKeyName: "denominaciones_metricas_repeticion_id_fkey"
            columns: ["repeticion_id"]
            isOneToOne: false
            referencedRelation: "repeticiones_metricas"
            referencedColumns: ["repeticion_id"]
          },
          {
            foreignKeyName: "denominaciones_metricas_seccion_id_fkey"
            columns: ["seccion_id"]
            isOneToOne: false
            referencedRelation: "estructuras_secciones"
            referencedColumns: ["seccion_id"]
          },
          {
            foreignKeyName: "denominaciones_metricas_variedad_id_fkey"
            columns: ["variedad_id"]
            isOneToOne: false
            referencedRelation: "variedades_arquitectura"
            referencedColumns: ["variedad_id"]
          },
        ]
      }
      editores: {
        Row: {
          activo: boolean | null
          created_at: string
          email: string
          institucion: string | null
          last_login: string | null
          nombre_completo: string
          orcid: string | null
          puede_importar_metrica: boolean
          role: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean | null
          created_at?: string
          email: string
          institucion?: string | null
          last_login?: string | null
          nombre_completo: string
          orcid?: string | null
          puede_importar_metrica?: boolean
          role: string
          updated_at?: string
          user_id: string
        }
        Update: {
          activo?: boolean | null
          created_at?: string
          email?: string
          institucion?: string | null
          last_login?: string | null
          nombre_completo?: string
          orcid?: string | null
          puede_importar_metrica?: boolean
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "editores_role_fkey"
            columns: ["role"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
        ]
      }
      equivalencias_respuestas_legadas: {
        Row: {
          arquitectura_id: string
          created_at: string
          dimension: string
          esquema_rima_id: string | null
          metro_id: string | null
          nota: string | null
          posicion_unidad: number | null
          repeticion_id: string | null
          seccion_id: string | null
          seccion_tratada_id: string | null
          termino_id: string
          valor_rasgo_id: string | null
          variedad_id: string | null
        }
        ComputedFields: never
        Insert: {
          arquitectura_id: string
          created_at?: string
          dimension: string
          esquema_rima_id?: string | null
          metro_id?: string | null
          nota?: string | null
          posicion_unidad?: number | null
          repeticion_id?: string | null
          seccion_id?: string | null
          seccion_tratada_id?: string | null
          termino_id: string
          valor_rasgo_id?: string | null
          variedad_id?: string | null
        }
        Update: {
          arquitectura_id?: string
          created_at?: string
          dimension?: string
          esquema_rima_id?: string | null
          metro_id?: string | null
          nota?: string | null
          posicion_unidad?: number | null
          repeticion_id?: string | null
          seccion_id?: string | null
          seccion_tratada_id?: string | null
          termino_id?: string
          valor_rasgo_id?: string | null
          variedad_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "equivalencias_respuestas_legadas_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_forma"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "equivalencias_respuestas_legadas_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_reglas_longitud"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "equivalencias_respuestas_legadas_esquema_rima_id_fkey"
            columns: ["esquema_rima_id"]
            isOneToOne: false
            referencedRelation: "esquemas_rima"
            referencedColumns: ["esquema_rima_id"]
          },
          {
            foreignKeyName: "equivalencias_respuestas_legadas_metro_id_fkey"
            columns: ["metro_id"]
            isOneToOne: false
            referencedRelation: "metros"
            referencedColumns: ["metro_id"]
          },
          {
            foreignKeyName: "equivalencias_respuestas_legadas_repeticion_id_fkey"
            columns: ["repeticion_id"]
            isOneToOne: false
            referencedRelation: "repeticiones_metricas"
            referencedColumns: ["repeticion_id"]
          },
          {
            foreignKeyName: "equivalencias_respuestas_legadas_seccion_id_fkey"
            columns: ["seccion_id"]
            isOneToOne: false
            referencedRelation: "estructuras_secciones"
            referencedColumns: ["seccion_id"]
          },
          {
            foreignKeyName: "equivalencias_respuestas_legadas_seccion_tratada_id_fkey"
            columns: ["seccion_tratada_id"]
            isOneToOne: false
            referencedRelation: "estructuras_secciones"
            referencedColumns: ["seccion_id"]
          },
          {
            foreignKeyName: "equivalencias_respuestas_legadas_termino_id_fkey"
            columns: ["termino_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "equivalencias_respuestas_legadas_valor_rasgo_id_fkey"
            columns: ["valor_rasgo_id"]
            isOneToOne: false
            referencedRelation: "rasgo_valores"
            referencedColumns: ["valor_id"]
          },
          {
            foreignKeyName: "equivalencias_respuestas_legadas_variedad_id_fkey"
            columns: ["variedad_id"]
            isOneToOne: false
            referencedRelation: "variedades_arquitectura"
            referencedColumns: ["variedad_id"]
          },
        ]
      }
      esquema_metrico_opciones: {
        Row: {
          created_at: string
          esquema_metrico_id: string
          metro_id: string
          nota: string | null
          orden: number | null
          rol: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          esquema_metrico_id: string
          metro_id: string
          nota?: string | null
          orden?: number | null
          rol?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          esquema_metrico_id?: string
          metro_id?: string
          nota?: string | null
          orden?: number | null
          rol?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "esquema_metrico_opciones_esquema_metrico_id_fkey"
            columns: ["esquema_metrico_id"]
            isOneToOne: false
            referencedRelation: "esquemas_metricos"
            referencedColumns: ["esquema_metrico_id"]
          },
          {
            foreignKeyName: "esquema_metrico_opciones_metro_id_fkey"
            columns: ["metro_id"]
            isOneToOne: false
            referencedRelation: "metros"
            referencedColumns: ["metro_id"]
          },
        ]
      }
      esquema_metrico_posiciones: {
        Row: {
          alternativa: number
          created_at: string
          esquema_metrico_id: string
          grupo_repeticion: string | null
          metro_id: string
          nota: string | null
          opcional: boolean
          posicion: number
          posicion_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alternativa?: number
          created_at?: string
          esquema_metrico_id: string
          grupo_repeticion?: string | null
          metro_id: string
          nota?: string | null
          opcional?: boolean
          posicion: number
          posicion_id?: string
          updated_at?: string
        }
        Update: {
          alternativa?: number
          created_at?: string
          esquema_metrico_id?: string
          grupo_repeticion?: string | null
          metro_id?: string
          nota?: string | null
          opcional?: boolean
          posicion?: number
          posicion_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "esquema_metrico_posiciones_esquema_metrico_id_fkey"
            columns: ["esquema_metrico_id"]
            isOneToOne: false
            referencedRelation: "esquemas_metricos"
            referencedColumns: ["esquema_metrico_id"]
          },
          {
            foreignKeyName: "esquema_metrico_posiciones_metro_id_fkey"
            columns: ["metro_id"]
            isOneToOne: false
            referencedRelation: "metros"
            referencedColumns: ["metro_id"]
          },
        ]
      }
      esquema_rima_enlaces: {
        Row: {
          bloque_destino: number | null
          bloque_origen: number
          created_at: string
          desplazamiento_bloque: number
          enlace_id: string
          esquema_rima_id: string
          nota: string | null
          posicion_destino: number
          posicion_origen: number
          ubicacion_destino: string
          ubicacion_origen: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bloque_destino?: number | null
          bloque_origen?: number
          created_at?: string
          desplazamiento_bloque?: number
          enlace_id?: string
          esquema_rima_id: string
          nota?: string | null
          posicion_destino: number
          posicion_origen: number
          ubicacion_destino?: string
          ubicacion_origen?: string
          updated_at?: string
        }
        Update: {
          bloque_destino?: number | null
          bloque_origen?: number
          created_at?: string
          desplazamiento_bloque?: number
          enlace_id?: string
          esquema_rima_id?: string
          nota?: string | null
          posicion_destino?: number
          posicion_origen?: number
          ubicacion_destino?: string
          ubicacion_origen?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "esquema_rima_enlaces_esquema_rima_id_fkey"
            columns: ["esquema_rima_id"]
            isOneToOne: false
            referencedRelation: "esquemas_rima"
            referencedColumns: ["esquema_rima_id"]
          },
        ]
      }
      esquema_rima_posiciones: {
        Row: {
          bloque: number
          clase_rima: string | null
          created_at: string
          esquema_rima_id: string
          nota: string | null
          opcional: boolean
          posicion: number
          posicion_id: string
          seccion: string | null
          suelto: boolean
          ubicacion: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bloque?: number
          clase_rima?: string | null
          created_at?: string
          esquema_rima_id: string
          nota?: string | null
          opcional?: boolean
          posicion: number
          posicion_id?: string
          seccion?: string | null
          suelto?: boolean
          ubicacion?: string
          updated_at?: string
        }
        Update: {
          bloque?: number
          clase_rima?: string | null
          created_at?: string
          esquema_rima_id?: string
          nota?: string | null
          opcional?: boolean
          posicion?: number
          posicion_id?: string
          seccion?: string | null
          suelto?: boolean
          ubicacion?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "esquema_rima_posiciones_esquema_rima_id_fkey"
            columns: ["esquema_rima_id"]
            isOneToOne: false
            referencedRelation: "esquemas_rima"
            referencedColumns: ["esquema_rima_id"]
          },
        ]
      }
      esquema_rima_restricciones: {
        Row: {
          created_at: string
          descripcion: string | null
          esquema_referido_id: string | null
          esquema_rima_id: string
          restriccion_id: string
          tipo: string
          updated_at: string
          valor_numero: number | null
          valor_texto: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descripcion?: string | null
          esquema_referido_id?: string | null
          esquema_rima_id: string
          restriccion_id?: string
          tipo: string
          updated_at?: string
          valor_numero?: number | null
          valor_texto?: string | null
        }
        Update: {
          created_at?: string
          descripcion?: string | null
          esquema_referido_id?: string | null
          esquema_rima_id?: string
          restriccion_id?: string
          tipo?: string
          updated_at?: string
          valor_numero?: number | null
          valor_texto?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "esquema_rima_restricciones_esquema_referido_id_fkey"
            columns: ["esquema_referido_id"]
            isOneToOne: false
            referencedRelation: "esquemas_rima"
            referencedColumns: ["esquema_rima_id"]
          },
          {
            foreignKeyName: "esquema_rima_restricciones_esquema_rima_id_fkey"
            columns: ["esquema_rima_id"]
            isOneToOne: false
            referencedRelation: "esquemas_rima"
            referencedColumns: ["esquema_rima_id"]
          },
        ]
      }
      esquemas_metricos: {
        Row: {
          arquitectura_id: string
          created_at: string
          descripcion: string | null
          esquema_metrico_id: string
          medida_uniforme: boolean | null
          nombre: string | null
          seccion_id: string | null
          slug: string
          tipo_secuencia: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquitectura_id: string
          created_at?: string
          descripcion?: string | null
          esquema_metrico_id?: string
          medida_uniforme?: boolean | null
          nombre?: string | null
          seccion_id?: string | null
          slug: string
          tipo_secuencia: string
          updated_at?: string
        }
        Update: {
          arquitectura_id?: string
          created_at?: string
          descripcion?: string | null
          esquema_metrico_id?: string
          medida_uniforme?: boolean | null
          nombre?: string | null
          seccion_id?: string | null
          slug?: string
          tipo_secuencia?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "esquemas_metricos_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_forma"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "esquemas_metricos_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_reglas_longitud"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "esquemas_metricos_seccion_id_fkey"
            columns: ["seccion_id"]
            isOneToOne: false
            referencedRelation: "estructuras_secciones"
            referencedColumns: ["seccion_id"]
          },
        ]
      }
      esquemas_rima: {
        Row: {
          arquitectura_id: string
          created_at: string
          descripcion: string | null
          esquema_rima_id: string
          modalidad: string
          nombre: string | null
          notacion: string | null
          origen_termino_id: string | null
          seccion_id: string | null
          slug: string
          tipo_rima_id: string | null
          tipo_secuencia: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquitectura_id: string
          created_at?: string
          descripcion?: string | null
          esquema_rima_id?: string
          modalidad?: string
          nombre?: string | null
          notacion?: string | null
          origen_termino_id?: string | null
          seccion_id?: string | null
          slug: string
          tipo_rima_id?: string | null
          tipo_secuencia?: string
          updated_at?: string
        }
        Update: {
          arquitectura_id?: string
          created_at?: string
          descripcion?: string | null
          esquema_rima_id?: string
          modalidad?: string
          nombre?: string | null
          notacion?: string | null
          origen_termino_id?: string | null
          seccion_id?: string | null
          slug?: string
          tipo_rima_id?: string | null
          tipo_secuencia?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "esquemas_rima_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_forma"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "esquemas_rima_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_reglas_longitud"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "esquemas_rima_origen_termino_id_fkey"
            columns: ["origen_termino_id"]
            isOneToOne: true
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "esquemas_rima_seccion_id_fkey"
            columns: ["seccion_id"]
            isOneToOne: false
            referencedRelation: "estructuras_secciones"
            referencedColumns: ["seccion_id"]
          },
          {
            foreignKeyName: "esquemas_rima_tipo_rima_id_fkey"
            columns: ["tipo_rima_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
        ]
      }
      estrofa_tipo_metros: {
        Row: {
          created_at: string
          estrofa_tipo_id: string
          metro_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          estrofa_tipo_id: string
          metro_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          estrofa_tipo_id?: string
          metro_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "estrofa_tipo_metros_estrofa_tipo_id_fkey"
            columns: ["estrofa_tipo_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "estrofa_tipo_metros_metro_id_fkey"
            columns: ["metro_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
        ]
      }
      estructuras_secciones: {
        Row: {
          arquitectura_id: string
          arquitectura_referenciada_id: string | null
          created_at: string
          esquema_metrico_id: string | null
          esquema_rima_id: string | null
          nombre: string | null
          nota: string | null
          orden: number
          primera_realizacion_define_patron: boolean
          repeticiones_max: number | null
          repeticiones_min: number | null
          seccion_id: string
          seccion_padre_id: string | null
          slug: string
          tipo_seccion: string
          updated_at: string
          versos_max: number | null
          versos_min: number | null
        }
        ComputedFields: never
        Insert: {
          arquitectura_id: string
          arquitectura_referenciada_id?: string | null
          created_at?: string
          esquema_metrico_id?: string | null
          esquema_rima_id?: string | null
          nombre?: string | null
          nota?: string | null
          orden: number
          primera_realizacion_define_patron?: boolean
          repeticiones_max?: number | null
          repeticiones_min?: number | null
          seccion_id?: string
          seccion_padre_id?: string | null
          slug: string
          tipo_seccion: string
          updated_at?: string
          versos_max?: number | null
          versos_min?: number | null
        }
        Update: {
          arquitectura_id?: string
          arquitectura_referenciada_id?: string | null
          created_at?: string
          esquema_metrico_id?: string | null
          esquema_rima_id?: string | null
          nombre?: string | null
          nota?: string | null
          orden?: number
          primera_realizacion_define_patron?: boolean
          repeticiones_max?: number | null
          repeticiones_min?: number | null
          seccion_id?: string
          seccion_padre_id?: string | null
          slug?: string
          tipo_seccion?: string
          updated_at?: string
          versos_max?: number | null
          versos_min?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "estructuras_secciones_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_forma"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "estructuras_secciones_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_reglas_longitud"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "estructuras_secciones_arquitectura_referenciada_id_fkey"
            columns: ["arquitectura_referenciada_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_forma"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "estructuras_secciones_arquitectura_referenciada_id_fkey"
            columns: ["arquitectura_referenciada_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_reglas_longitud"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "estructuras_secciones_esquema_metrico_id_fkey"
            columns: ["esquema_metrico_id"]
            isOneToOne: false
            referencedRelation: "esquemas_metricos"
            referencedColumns: ["esquema_metrico_id"]
          },
          {
            foreignKeyName: "estructuras_secciones_esquema_rima_id_fkey"
            columns: ["esquema_rima_id"]
            isOneToOne: false
            referencedRelation: "esquemas_rima"
            referencedColumns: ["esquema_rima_id"]
          },
          {
            foreignKeyName: "estructuras_secciones_seccion_padre_id_fkey"
            columns: ["seccion_padre_id"]
            isOneToOne: false
            referencedRelation: "estructuras_secciones"
            referencedColumns: ["seccion_id"]
          },
        ]
      }
      fichas_completas: {
        Row: {
          autor_ficha_publico: string | null
          bibliografia: string | null
          created_at: string
          edicion_base: string | null
          editor_asignado: string | null
          estado: string
          fecha_asignacion: string | null
          fecha_cambio_estado: string | null
          fecha_publicacion: string | null
          importacion_reutilizada: string | null
          inicio_elaboracion: string | null
          obra_id: string
          observaciones: string | null
          procedencia_registro: string
          reutilizar_anotacion_previa: boolean | null
          sin_eventos_sobrenaturales: boolean
          sin_figuras_donaire: boolean
          sin_personajes_sobrenaturales: boolean
          updated_at: string
          visible_publico: boolean | null
        }
        ComputedFields: never
        Insert: {
          autor_ficha_publico?: string | null
          bibliografia?: string | null
          created_at?: string
          edicion_base?: string | null
          editor_asignado?: string | null
          estado: string
          fecha_asignacion?: string | null
          fecha_cambio_estado?: string | null
          fecha_publicacion?: string | null
          importacion_reutilizada?: string | null
          inicio_elaboracion?: string | null
          obra_id: string
          observaciones?: string | null
          procedencia_registro: string
          reutilizar_anotacion_previa?: boolean | null
          sin_eventos_sobrenaturales?: boolean
          sin_figuras_donaire?: boolean
          sin_personajes_sobrenaturales?: boolean
          updated_at?: string
          visible_publico?: boolean | null
        }
        Update: {
          autor_ficha_publico?: string | null
          bibliografia?: string | null
          created_at?: string
          edicion_base?: string | null
          editor_asignado?: string | null
          estado?: string
          fecha_asignacion?: string | null
          fecha_cambio_estado?: string | null
          fecha_publicacion?: string | null
          importacion_reutilizada?: string | null
          inicio_elaboracion?: string | null
          obra_id?: string
          observaciones?: string | null
          procedencia_registro?: string
          reutilizar_anotacion_previa?: boolean | null
          sin_eventos_sobrenaturales?: boolean
          sin_figuras_donaire?: boolean
          sin_personajes_sobrenaturales?: boolean
          updated_at?: string
          visible_publico?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "fichas_completas_editor_asignado_fkey"
            columns: ["editor_asignado"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "fichas_completas_estado_fkey"
            columns: ["estado"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "fichas_completas_importacion_reutilizada_fkey"
            columns: ["importacion_reutilizada"]
            isOneToOne: false
            referencedRelation: "importaciones_metricas"
            referencedColumns: ["importacion_id"]
          },
          {
            foreignKeyName: "fichas_completas_importacion_reutilizada_fkey"
            columns: ["importacion_reutilizada"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["importacion_id"]
          },
          {
            foreignKeyName: "fichas_completas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: true
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "fichas_completas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: true
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "fichas_completas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: true
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
        ]
      }
      forma_relaciones: {
        Row: {
          cantidad_max: number | null
          cantidad_min: number | null
          created_at: string
          forma_destino_id: string
          forma_origen_id: string
          nota: string | null
          orden_composicion: number | null
          relacion_id: string
          tipo_relacion: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cantidad_max?: number | null
          cantidad_min?: number | null
          created_at?: string
          forma_destino_id: string
          forma_origen_id: string
          nota?: string | null
          orden_composicion?: number | null
          relacion_id?: string
          tipo_relacion: string
          updated_at?: string
        }
        Update: {
          cantidad_max?: number | null
          cantidad_min?: number | null
          created_at?: string
          forma_destino_id?: string
          forma_origen_id?: string
          nota?: string | null
          orden_composicion?: number | null
          relacion_id?: string
          tipo_relacion?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "forma_relaciones_forma_destino_id_fkey"
            columns: ["forma_destino_id"]
            isOneToOne: false
            referencedRelation: "formas_metricas"
            referencedColumns: ["forma_id"]
          },
          {
            foreignKeyName: "forma_relaciones_forma_destino_id_fkey"
            columns: ["forma_destino_id"]
            isOneToOne: false
            referencedRelation: "propuesta_metrica_secuencia"
            referencedColumns: ["forma_propuesta_id"]
          },
          {
            foreignKeyName: "forma_relaciones_forma_origen_id_fkey"
            columns: ["forma_origen_id"]
            isOneToOne: false
            referencedRelation: "formas_metricas"
            referencedColumns: ["forma_id"]
          },
          {
            foreignKeyName: "forma_relaciones_forma_origen_id_fkey"
            columns: ["forma_origen_id"]
            isOneToOne: false
            referencedRelation: "propuesta_metrica_secuencia"
            referencedColumns: ["forma_propuesta_id"]
          },
        ]
      }
      formas_metricas: {
        Row: {
          activo: boolean
          created_at: string
          created_by: string | null
          definicion: string | null
          forma_id: string
          nivel_estructural: string
          nombre: string
          origen_termino_id: string | null
          slug: string
          tipo_registro: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          created_at?: string
          created_by?: string | null
          definicion?: string | null
          forma_id?: string
          nivel_estructural?: string
          nombre: string
          origen_termino_id?: string | null
          slug: string
          tipo_registro?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          activo?: boolean
          created_at?: string
          created_by?: string | null
          definicion?: string | null
          forma_id?: string
          nivel_estructural?: string
          nombre?: string
          origen_termino_id?: string | null
          slug?: string
          tipo_registro?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "formas_metricas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "formas_metricas_origen_termino_id_fkey"
            columns: ["origen_termino_id"]
            isOneToOne: true
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "formas_metricas_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
        ]
      }
      formas_tradiciones: {
        Row: {
          created_at: string
          cronologia: string | null
          forma_id: string
          nota: string | null
          tradicion_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cronologia?: string | null
          forma_id: string
          nota?: string | null
          tradicion_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          cronologia?: string | null
          forma_id?: string
          nota?: string | null
          tradicion_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "formas_tradiciones_forma_id_fkey"
            columns: ["forma_id"]
            isOneToOne: false
            referencedRelation: "formas_metricas"
            referencedColumns: ["forma_id"]
          },
          {
            foreignKeyName: "formas_tradiciones_forma_id_fkey"
            columns: ["forma_id"]
            isOneToOne: false
            referencedRelation: "propuesta_metrica_secuencia"
            referencedColumns: ["forma_propuesta_id"]
          },
          {
            foreignKeyName: "formas_tradiciones_tradicion_id_fkey"
            columns: ["tradicion_id"]
            isOneToOne: false
            referencedRelation: "tradiciones_metricas"
            referencedColumns: ["tradicion_id"]
          },
        ]
      }
      fuentes_metricas: {
        Row: {
          anio: number | null
          autoria: string | null
          cita: string | null
          created_at: string
          doi: string | null
          fuente_id: string
          nota: string | null
          publicacion: string | null
          tipo: string | null
          titulo: string
          updated_at: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          anio?: number | null
          autoria?: string | null
          cita?: string | null
          created_at?: string
          doi?: string | null
          fuente_id?: string
          nota?: string | null
          publicacion?: string | null
          tipo?: string | null
          titulo: string
          updated_at?: string
          url?: string | null
        }
        Update: {
          anio?: number | null
          autoria?: string | null
          cita?: string | null
          created_at?: string
          doi?: string | null
          fuente_id?: string
          nota?: string | null
          publicacion?: string | null
          tipo?: string | null
          titulo?: string
          updated_at?: string
          url?: string | null
        }
        Relationships: []
      }
      grupos_atribucion: {
        Row: {
          created_at: string
          grupo_atribucion_id: string
          jornada_id: string | null
          obra_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grupo_atribucion_id?: string
          jornada_id?: string | null
          obra_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          grupo_atribucion_id?: string
          jornada_id?: string | null
          obra_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grupos_atribucion_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "cuadros_estructura"
            referencedColumns: ["jornada_id"]
          },
          {
            foreignKeyName: "grupos_atribucion_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "jornadas"
            referencedColumns: ["jornada_id"]
          },
          {
            foreignKeyName: "grupos_atribucion_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "grupos_atribucion_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "grupos_atribucion_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
        ]
      }
      grupos_eleccion_metrica: {
        Row: {
          activo: boolean
          alcance: string
          arquitectura_id: string
          ayuda_editor: string | null
          created_at: string
          define_norma: boolean
          dimension: string
          grupo_eleccion_id: string
          orden: number | null
          permite_aplicar_global: boolean
          rasgo_id: string | null
          seccion_id: string | null
          seccion_tratada_id: string | null
          selecciones_max: number
          selecciones_min: number
          slug: string
          solo_si_tipo_rima_id: string | null
          tipo_control: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          alcance?: string
          arquitectura_id: string
          ayuda_editor?: string | null
          created_at?: string
          define_norma?: boolean
          dimension: string
          grupo_eleccion_id?: string
          orden?: number | null
          permite_aplicar_global?: boolean
          rasgo_id?: string | null
          seccion_id?: string | null
          seccion_tratada_id?: string | null
          selecciones_max?: number
          selecciones_min?: number
          slug: string
          solo_si_tipo_rima_id?: string | null
          tipo_control?: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          alcance?: string
          arquitectura_id?: string
          ayuda_editor?: string | null
          created_at?: string
          define_norma?: boolean
          dimension?: string
          grupo_eleccion_id?: string
          orden?: number | null
          permite_aplicar_global?: boolean
          rasgo_id?: string | null
          seccion_id?: string | null
          seccion_tratada_id?: string | null
          selecciones_max?: number
          selecciones_min?: number
          slug?: string
          solo_si_tipo_rima_id?: string | null
          tipo_control?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grupos_eleccion_metrica_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_forma"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "grupos_eleccion_metrica_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_reglas_longitud"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "grupos_eleccion_metrica_rasgo_id_fkey"
            columns: ["rasgo_id"]
            isOneToOne: false
            referencedRelation: "rasgos_metricos"
            referencedColumns: ["rasgo_id"]
          },
          {
            foreignKeyName: "grupos_eleccion_metrica_seccion_id_fkey"
            columns: ["seccion_id"]
            isOneToOne: false
            referencedRelation: "estructuras_secciones"
            referencedColumns: ["seccion_id"]
          },
          {
            foreignKeyName: "grupos_eleccion_metrica_seccion_tratada_id_fkey"
            columns: ["seccion_tratada_id"]
            isOneToOne: false
            referencedRelation: "estructuras_secciones"
            referencedColumns: ["seccion_id"]
          },
          {
            foreignKeyName: "grupos_eleccion_metrica_solo_si_tipo_rima_id_fkey"
            columns: ["solo_si_tipo_rima_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
        ]
      }
      importaciones_metricas: {
        Row: {
          autor_id: string | null
          coincidencias_revisadas: string[]
          datos_confirmados: NonNullable<Json>
          entrada_original: NonNullable<Json>
          genero_id: string
          importacion_id: string
          importado_en: string
          importado_por: string
          modificado_en: string | null
          obra_id: string
          peticion_id: string
          sha256_jsonb: string
          usada_en_corpus: boolean
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          coincidencias_revisadas?: string[]
          datos_confirmados: NonNullable<Json>
          entrada_original: NonNullable<Json>
          genero_id: string
          importacion_id?: string
          importado_en?: string
          importado_por: string
          modificado_en?: string | null
          obra_id: string
          peticion_id: string
          sha256_jsonb: string
          usada_en_corpus?: boolean
        }
        Update: {
          autor_id?: string | null
          coincidencias_revisadas?: string[]
          datos_confirmados?: NonNullable<Json>
          entrada_original?: NonNullable<Json>
          genero_id?: string
          importacion_id?: string
          importado_en?: string
          importado_por?: string
          modificado_en?: string | null
          obra_id?: string
          peticion_id?: string
          sha256_jsonb?: string
          usada_en_corpus?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "importaciones_metricas_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "autores"
            referencedColumns: ["autor_id"]
          },
          {
            foreignKeyName: "importaciones_metricas_genero_id_fkey"
            columns: ["genero_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "importaciones_metricas_importado_por_fkey"
            columns: ["importado_por"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "importaciones_metricas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "importaciones_metricas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "importaciones_metricas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
        ]
      }
      jornadas: {
        Row: {
          created_at: string
          jornada_id: string
          jornada_num: number
          obra_id: string
          updated_at: string
          v_fin: number
          v_ini: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          jornada_id?: string
          jornada_num?: number
          obra_id: string
          updated_at?: string
          v_fin: number
          v_ini: number
        }
        Update: {
          created_at?: string
          jornada_id?: string
          jornada_num?: number
          obra_id?: string
          updated_at?: string
          v_fin?: number
          v_ini?: number
        }
        Relationships: [
          {
            foreignKeyName: "jornadas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "jornadas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "jornadas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
        ]
      }
      metrica_minima_secuencias: {
        Row: {
          arquitectura_id: string | null
          datos_minimos: NonNullable<Json>
          forma_id: string | null
          importacion_id: string
          secuencia_id: string
          segmentacion: string
          segmento_ref: string
        }
        ComputedFields: never
        Insert: {
          arquitectura_id?: string | null
          datos_minimos: NonNullable<Json>
          forma_id?: string | null
          importacion_id: string
          secuencia_id: string
          segmentacion: string
          segmento_ref: string
        }
        Update: {
          arquitectura_id?: string | null
          datos_minimos?: NonNullable<Json>
          forma_id?: string | null
          importacion_id?: string
          secuencia_id?: string
          segmentacion?: string
          segmento_ref?: string
        }
        Relationships: [
          {
            foreignKeyName: "metrica_minima_secuencias_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_forma"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "metrica_minima_secuencias_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_reglas_longitud"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "metrica_minima_secuencias_forma_id_fkey"
            columns: ["forma_id"]
            isOneToOne: false
            referencedRelation: "formas_metricas"
            referencedColumns: ["forma_id"]
          },
          {
            foreignKeyName: "metrica_minima_secuencias_forma_id_fkey"
            columns: ["forma_id"]
            isOneToOne: false
            referencedRelation: "propuesta_metrica_secuencia"
            referencedColumns: ["forma_propuesta_id"]
          },
          {
            foreignKeyName: "metrica_minima_secuencias_importacion_id_fkey"
            columns: ["importacion_id"]
            isOneToOne: false
            referencedRelation: "importaciones_metricas"
            referencedColumns: ["importacion_id"]
          },
          {
            foreignKeyName: "metrica_minima_secuencias_importacion_id_fkey"
            columns: ["importacion_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["importacion_id"]
          },
          {
            foreignKeyName: "metrica_minima_secuencias_secuencia_id_fkey"
            columns: ["secuencia_id"]
            isOneToOne: true
            referencedRelation: "propuesta_metrica_secuencia"
            referencedColumns: ["secuencia_id"]
          },
          {
            foreignKeyName: "metrica_minima_secuencias_secuencia_id_fkey"
            columns: ["secuencia_id"]
            isOneToOne: true
            referencedRelation: "secuencias_metricas"
            referencedColumns: ["secuencia_id"]
          },
        ]
      }
      metro_segmentos: {
        Row: {
          alternativa: number
          created_at: string
          funcion: string | null
          metro_id: string
          nota: string | null
          pausa_posterior: string | null
          posicion: number
          segmento_id: string
          silabas: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alternativa?: number
          created_at?: string
          funcion?: string | null
          metro_id: string
          nota?: string | null
          pausa_posterior?: string | null
          posicion: number
          segmento_id?: string
          silabas: number
          updated_at?: string
        }
        Update: {
          alternativa?: number
          created_at?: string
          funcion?: string | null
          metro_id?: string
          nota?: string | null
          pausa_posterior?: string | null
          posicion?: number
          segmento_id?: string
          silabas?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "metro_segmentos_metro_id_fkey"
            columns: ["metro_id"]
            isOneToOne: false
            referencedRelation: "metros"
            referencedColumns: ["metro_id"]
          },
        ]
      }
      metros: {
        Row: {
          activo: boolean
          arte: string | null
          composicion: string | null
          created_at: string
          descripcion: string | null
          metro_id: string
          nombre: string
          orden: number | null
          origen_termino_id: string | null
          silabas: number
          slug: string
          tipo: string
          tipo_cesura: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          arte?: never
          composicion?: string | null
          created_at?: string
          descripcion?: string | null
          metro_id?: string
          nombre: string
          orden?: number | null
          origen_termino_id?: string | null
          silabas: number
          slug: string
          tipo?: string
          tipo_cesura?: string | null
          updated_at?: string
        }
        Update: {
          activo?: boolean
          arte?: never
          composicion?: string | null
          created_at?: string
          descripcion?: string | null
          metro_id?: string
          nombre?: string
          orden?: number | null
          origen_termino_id?: string | null
          silabas?: number
          slug?: string
          tipo?: string
          tipo_cesura?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "metros_origen_termino_id_fkey"
            columns: ["origen_termino_id"]
            isOneToOne: true
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
        ]
      }
      migracion_secuencias: {
        Row: {
          anotacion_id: string | null
          correcciones: NonNullable<Json>
          migrada_en: string
          migrada_por: string | null
          notas: string | null
          obra_id: string
          origen_termino_id: string | null
          respuestas: NonNullable<Json>
          resultado: string
          secuencia_id: string
          termino_legado: string | null
        }
        ComputedFields: never
        Insert: {
          anotacion_id?: string | null
          correcciones?: NonNullable<Json>
          migrada_en?: string
          migrada_por?: string | null
          notas?: string | null
          obra_id: string
          origen_termino_id?: string | null
          respuestas?: NonNullable<Json>
          resultado: string
          secuencia_id: string
          termino_legado?: string | null
        }
        Update: {
          anotacion_id?: string | null
          correcciones?: NonNullable<Json>
          migrada_en?: string
          migrada_por?: string | null
          notas?: string | null
          obra_id?: string
          origen_termino_id?: string | null
          respuestas?: NonNullable<Json>
          resultado?: string
          secuencia_id?: string
          termino_legado?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "migracion_secuencias_anotacion_id_fkey"
            columns: ["anotacion_id"]
            isOneToOne: false
            referencedRelation: "anotaciones_metricas"
            referencedColumns: ["anotacion_id"]
          },
          {
            foreignKeyName: "migracion_secuencias_migrada_por_fkey"
            columns: ["migrada_por"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "migracion_secuencias_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "migracion_secuencias_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "migracion_secuencias_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "migracion_secuencias_origen_termino_id_fkey"
            columns: ["origen_termino_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "migracion_secuencias_secuencia_id_fkey"
            columns: ["secuencia_id"]
            isOneToOne: true
            referencedRelation: "propuesta_metrica_secuencia"
            referencedColumns: ["secuencia_id"]
          },
          {
            foreignKeyName: "migracion_secuencias_secuencia_id_fkey"
            columns: ["secuencia_id"]
            isOneToOne: true
            referencedRelation: "secuencias_metricas"
            referencedColumns: ["secuencia_id"]
          },
        ]
      }
      obras: {
        Row: {
          created_at: string
          genero_id: string | null
          genero_literal: string | null
          obra_id: string
          slug: string
          titulo: string
          titulo_normalizado: string | null
          total_versos: number | null
          updated_at: string
          variantes_titulo: string[] | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          genero_id?: string | null
          genero_literal?: string | null
          obra_id?: string
          slug?: string
          titulo: string
          titulo_normalizado?: string | null
          total_versos?: number | null
          updated_at?: string
          variantes_titulo?: string[] | null
        }
        Update: {
          created_at?: string
          genero_id?: string | null
          genero_literal?: string | null
          obra_id?: string
          slug?: string
          titulo?: string
          titulo_normalizado?: string | null
          total_versos?: number | null
          updated_at?: string
          variantes_titulo?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "obras_genero_id_fkey"
            columns: ["genero_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
        ]
      }
      obras_corpus: {
        Row: {
          corpus_id: string
          obra_id: string
        }
        ComputedFields: never
        Insert: {
          corpus_id: string
          obra_id: string
        }
        Update: {
          corpus_id?: string
          obra_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "obras_corpus_corpus_id_fkey"
            columns: ["corpus_id"]
            isOneToOne: false
            referencedRelation: "corpus"
            referencedColumns: ["corpus_id"]
          },
          {
            foreignKeyName: "obras_corpus_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "obras_corpus_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "obras_corpus_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
        ]
      }
      obras_dataciones: {
        Row: {
          aproximada: boolean
          clase: string
          fin: number | null
          fin_inclusivo: boolean
          fuente: string | null
          inicio: number | null
          inicio_inclusivo: boolean
          obra_id: string
        }
        ComputedFields: never
        Insert: {
          aproximada?: boolean
          clase: string
          fin?: number | null
          fin_inclusivo?: boolean
          fuente?: string | null
          inicio?: number | null
          inicio_inclusivo?: boolean
          obra_id: string
        }
        Update: {
          aproximada?: boolean
          clase?: string
          fin?: number | null
          fin_inclusivo?: boolean
          fuente?: string | null
          inicio?: number | null
          inicio_inclusivo?: boolean
          obra_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "obras_dataciones_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "obras_dataciones_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "obras_dataciones_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
        ]
      }
      obras_resumen: {
        Row: {
          actualizado_en: string | null
          autores: string[]
          cuadros_tramos: Json | null
          densidad_transiciones: number | null
          ficha: Json | null
          formas_busqueda: string[]
          formas_presentes: string[] | null
          intervencion_donaire: string | null
          intervencion_femenina: string | null
          intervencion_sobrenaturales: string | null
          jornadas_tramos: Json | null
          metrica_sucia: boolean
          metros_presentes: string[] | null
          n_formas_distintas: number | null
          n_jornadas: number | null
          n_secuencias: number | null
          numero_efectivo_formas: number | null
          obra_id: string
          p_max: number | null
          pct_cantado: number | null
          perfil_formas: Json | null
          subtipos_presentes: string[] | null
          tiene_cambio_espacio: boolean | null
          tiene_evento_sobrenatural: boolean
          tiene_versos_partidos: boolean | null
          tipos_forma_presentes: string[] | null
          total_versos: number | null
          tramos: Json | null
          variaciones_presentes: string[] | null
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string | null
          autores?: string[]
          cuadros_tramos?: Json | null
          densidad_transiciones?: number | null
          ficha?: Json | null
          formas_busqueda?: never
          formas_presentes?: string[] | null
          intervencion_donaire?: string | null
          intervencion_femenina?: string | null
          intervencion_sobrenaturales?: string | null
          jornadas_tramos?: Json | null
          metrica_sucia?: boolean
          metros_presentes?: string[] | null
          n_formas_distintas?: number | null
          n_jornadas?: number | null
          n_secuencias?: number | null
          numero_efectivo_formas?: number | null
          obra_id: string
          p_max?: number | null
          pct_cantado?: number | null
          perfil_formas?: Json | null
          subtipos_presentes?: string[] | null
          tiene_cambio_espacio?: boolean | null
          tiene_evento_sobrenatural?: boolean
          tiene_versos_partidos?: boolean | null
          tipos_forma_presentes?: string[] | null
          total_versos?: number | null
          tramos?: Json | null
          variaciones_presentes?: string[] | null
        }
        Update: {
          actualizado_en?: string | null
          autores?: string[]
          cuadros_tramos?: Json | null
          densidad_transiciones?: number | null
          ficha?: Json | null
          formas_busqueda?: never
          formas_presentes?: string[] | null
          intervencion_donaire?: string | null
          intervencion_femenina?: string | null
          intervencion_sobrenaturales?: string | null
          jornadas_tramos?: Json | null
          metrica_sucia?: boolean
          metros_presentes?: string[] | null
          n_formas_distintas?: number | null
          n_jornadas?: number | null
          n_secuencias?: number | null
          numero_efectivo_formas?: number | null
          obra_id?: string
          p_max?: number | null
          pct_cantado?: number | null
          perfil_formas?: Json | null
          subtipos_presentes?: string[] | null
          tiene_cambio_espacio?: boolean | null
          tiene_evento_sobrenatural?: boolean
          tiene_versos_partidos?: boolean | null
          tipos_forma_presentes?: string[] | null
          total_versos?: number | null
          tramos?: Json | null
          variaciones_presentes?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "obras_resumen_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: true
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "obras_resumen_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: true
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "obras_resumen_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: true
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
        ]
      }
      obras_revisores: {
        Row: {
          asignado_por: string
          created_at: string
          obra_id: string
          revisor_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asignado_por: string
          created_at?: string
          obra_id: string
          revisor_id: string
          updated_at?: string
        }
        Update: {
          asignado_por?: string
          created_at?: string
          obra_id?: string
          revisor_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "obras_revisores_asignado_por_fkey"
            columns: ["asignado_por"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "obras_revisores_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "fichas_completas"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "obras_revisores_revisor_id_fkey"
            columns: ["revisor_id"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
        ]
      }
      proyecto_activo: {
        Row: {
          created_at: string
          id: number
          status: string | null
          timestamp: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          status?: string | null
          timestamp?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: number
          status?: string | null
          timestamp?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      rasgo_valores: {
        Row: {
          activo: boolean
          created_at: string
          descripcion: string | null
          nombre: string
          orden: number | null
          origen_termino_id: string | null
          rasgo_id: string
          slug: string
          updated_at: string
          valor_id: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          nombre: string
          orden?: number | null
          origen_termino_id?: string | null
          rasgo_id: string
          slug: string
          updated_at?: string
          valor_id?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          nombre?: string
          orden?: number | null
          origen_termino_id?: string | null
          rasgo_id?: string
          slug?: string
          updated_at?: string
          valor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rasgo_valores_origen_termino_id_fkey"
            columns: ["origen_termino_id"]
            isOneToOne: true
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "rasgo_valores_rasgo_id_fkey"
            columns: ["rasgo_id"]
            isOneToOne: false
            referencedRelation: "rasgos_metricos"
            referencedColumns: ["rasgo_id"]
          },
        ]
      }
      rasgos_metricos: {
        Row: {
          activo: boolean
          created_at: string
          demarcable: boolean
          descripcion: string | null
          escala_recuento: string
          naturaleza: string
          nombre: string
          observabilidad: string
          rasgo_id: string
          slug: string
          tipo_valor: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          created_at?: string
          demarcable?: boolean
          descripcion?: string | null
          escala_recuento: string
          naturaleza: string
          nombre: string
          observabilidad?: string
          rasgo_id?: string
          slug: string
          tipo_valor?: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          demarcable?: boolean
          descripcion?: string | null
          escala_recuento?: string
          naturaleza?: string
          nombre?: string
          observabilidad?: string
          rasgo_id?: string
          slug?: string
          tipo_valor?: string
          updated_at?: string
        }
        Relationships: []
      }
      relaciones_obras: {
        Row: {
          actualizado_en: string
          aprobado_en: string | null
          aprobado_por: string | null
          creado_en: string
          fuente: string
          jornada: number | null
          obra_origen_id: string
          orden: number | null
          origen_acompana: boolean
          otra_obra_id: string | null
          posicion: string
          referencia_obra: string | null
          registrado_por: string | null
          relacion_id: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          aprobado_en?: string | null
          aprobado_por?: string | null
          creado_en?: string
          fuente: string
          jornada?: number | null
          obra_origen_id: string
          orden?: number | null
          origen_acompana: boolean
          otra_obra_id?: string | null
          posicion: string
          referencia_obra?: string | null
          registrado_por?: string | null
          relacion_id?: string
        }
        Update: {
          actualizado_en?: string
          aprobado_en?: string | null
          aprobado_por?: string | null
          creado_en?: string
          fuente?: string
          jornada?: number | null
          obra_origen_id?: string
          orden?: number | null
          origen_acompana?: boolean
          otra_obra_id?: string | null
          posicion?: string
          referencia_obra?: string | null
          registrado_por?: string | null
          relacion_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "relaciones_obras_aprobado_por_fkey"
            columns: ["aprobado_por"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "relaciones_obras_obra_origen_id_fkey"
            columns: ["obra_origen_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "relaciones_obras_obra_origen_id_fkey"
            columns: ["obra_origen_id"]
            isOneToOne: false
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "relaciones_obras_obra_origen_id_fkey"
            columns: ["obra_origen_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "relaciones_obras_otra_obra_id_fkey"
            columns: ["otra_obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "relaciones_obras_otra_obra_id_fkey"
            columns: ["otra_obra_id"]
            isOneToOne: false
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "relaciones_obras_otra_obra_id_fkey"
            columns: ["otra_obra_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "relaciones_obras_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
        ]
      }
      repeticion_posiciones: {
        Row: {
          bloque: number
          bloque_origen: number | null
          condicion: string | null
          created_at: string
          etiqueta_funcional: string | null
          posicion: number
          posicion_id: string
          posicion_origen: number | null
          repeticion_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bloque?: number
          bloque_origen?: number | null
          condicion?: string | null
          created_at?: string
          etiqueta_funcional?: string | null
          posicion: number
          posicion_id?: string
          posicion_origen?: number | null
          repeticion_id: string
          updated_at?: string
        }
        Update: {
          bloque?: number
          bloque_origen?: number | null
          condicion?: string | null
          created_at?: string
          etiqueta_funcional?: string | null
          posicion?: number
          posicion_id?: string
          posicion_origen?: number | null
          repeticion_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "repeticion_posiciones_repeticion_id_fkey"
            columns: ["repeticion_id"]
            isOneToOne: false
            referencedRelation: "repeticiones_metricas"
            referencedColumns: ["repeticion_id"]
          },
        ]
      }
      repeticiones_metricas: {
        Row: {
          arquitectura_id: string
          created_at: string
          descripcion: string | null
          extension_desde_seccion_id: string | null
          materializa_seccion_id: string | null
          modalidad: string
          nombre: string
          repeticion_id: string
          slug: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquitectura_id: string
          created_at?: string
          descripcion?: string | null
          extension_desde_seccion_id?: string | null
          materializa_seccion_id?: string | null
          modalidad?: string
          nombre: string
          repeticion_id?: string
          slug: string
          tipo: string
          updated_at?: string
        }
        Update: {
          arquitectura_id?: string
          created_at?: string
          descripcion?: string | null
          extension_desde_seccion_id?: string | null
          materializa_seccion_id?: string | null
          modalidad?: string
          nombre?: string
          repeticion_id?: string
          slug?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "repeticiones_metricas_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_forma"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "repeticiones_metricas_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_reglas_longitud"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "repeticiones_metricas_extension_desde_seccion_id_fkey"
            columns: ["extension_desde_seccion_id"]
            isOneToOne: false
            referencedRelation: "estructuras_secciones"
            referencedColumns: ["seccion_id"]
          },
          {
            foreignKeyName: "repeticiones_metricas_materializa_seccion_id_fkey"
            columns: ["materializa_seccion_id"]
            isOneToOne: false
            referencedRelation: "estructuras_secciones"
            referencedColumns: ["seccion_id"]
          },
        ]
      }
      secciones_publicas: {
        Row: {
          activa: boolean
          descripcion: string | null
          label: string
          orden: number
          scope_minimo: string
          seccion_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activa?: boolean
          descripcion?: string | null
          label: string
          orden?: number
          scope_minimo?: string
          seccion_id: string
          updated_at?: string
        }
        Update: {
          activa?: boolean
          descripcion?: string | null
          label?: string
          orden?: number
          scope_minimo?: string
          seccion_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      secuencias_caracterizaciones_rango: {
        Row: {
          caracterizacion_rango_id: string
          created_at: string
          observaciones: string | null
          secuencia_id: string
          tipo_caracterizacion_rango_id: string
          updated_at: string
          v_fin: number
          v_ini: number
        }
        ComputedFields: never
        Insert: {
          caracterizacion_rango_id?: string
          created_at?: string
          observaciones?: string | null
          secuencia_id: string
          tipo_caracterizacion_rango_id: string
          updated_at?: string
          v_fin: number
          v_ini: number
        }
        Update: {
          caracterizacion_rango_id?: string
          created_at?: string
          observaciones?: string | null
          secuencia_id?: string
          tipo_caracterizacion_rango_id?: string
          updated_at?: string
          v_fin?: number
          v_ini?: number
        }
        Relationships: [
          {
            foreignKeyName: "secuencias_caracterizaciones_rango_secuencia_id_fkey"
            columns: ["secuencia_id"]
            isOneToOne: false
            referencedRelation: "propuesta_metrica_secuencia"
            referencedColumns: ["secuencia_id"]
          },
          {
            foreignKeyName: "secuencias_caracterizaciones_rango_secuencia_id_fkey"
            columns: ["secuencia_id"]
            isOneToOne: false
            referencedRelation: "secuencias_metricas"
            referencedColumns: ["secuencia_id"]
          },
          {
            foreignKeyName: "secuencias_caracterizaciones_rango_tipo_caracterizacion_rango_i"
            columns: ["tipo_caracterizacion_rango_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
        ]
      }
      secuencias_metricas: {
        Row: {
          created_at: string
          estrofa_tipo_id: string | null
          evento_sobrenatural: boolean | null
          generos_intervinientes: string[] | null
          inaugura_espacio: boolean | null
          intervencion_figuras_donaire: string | null
          intervencion_personajes_femeninos: string | null
          intervencion_personajes_sobrenaturales: string | null
          n_versos: number
          obra_id: string
          secuencia_id: string
          sinopsis: string | null
          updated_at: string
          v_fin: number
          v_ini: number
          versos_partidos: boolean | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          estrofa_tipo_id?: string | null
          evento_sobrenatural?: boolean | null
          generos_intervinientes?: string[] | null
          inaugura_espacio?: boolean | null
          intervencion_figuras_donaire?: string | null
          intervencion_personajes_femeninos?: string | null
          intervencion_personajes_sobrenaturales?: string | null
          n_versos: number
          obra_id: string
          secuencia_id?: string
          sinopsis?: string | null
          updated_at?: string
          v_fin: number
          v_ini: number
          versos_partidos?: boolean | null
        }
        Update: {
          created_at?: string
          estrofa_tipo_id?: string | null
          evento_sobrenatural?: boolean | null
          generos_intervinientes?: string[] | null
          inaugura_espacio?: boolean | null
          intervencion_figuras_donaire?: string | null
          intervencion_personajes_femeninos?: string | null
          intervencion_personajes_sobrenaturales?: string | null
          n_versos?: number
          obra_id?: string
          secuencia_id?: string
          sinopsis?: string | null
          updated_at?: string
          v_fin?: number
          v_ini?: number
          versos_partidos?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "secuencias_metricas_estrofa_tipo_id_fkey"
            columns: ["estrofa_tipo_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "secuencias_metricas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "secuencias_metricas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "secuencias_metricas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
        ]
      }
      secuencias_subtipos_estrofa: {
        Row: {
          created_at: string
          secuencia_id: string
          subtipo_estrofa_id: string
          subtipo_secuencia_id: string
          updated_at: string
          v_fin: number
          v_ini: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          secuencia_id: string
          subtipo_estrofa_id: string
          subtipo_secuencia_id?: string
          updated_at?: string
          v_fin: number
          v_ini: number
        }
        Update: {
          created_at?: string
          secuencia_id?: string
          subtipo_estrofa_id?: string
          subtipo_secuencia_id?: string
          updated_at?: string
          v_fin?: number
          v_ini?: number
        }
        Relationships: [
          {
            foreignKeyName: "secuencias_subtipos_estrofa_secuencia_id_fkey"
            columns: ["secuencia_id"]
            isOneToOne: false
            referencedRelation: "propuesta_metrica_secuencia"
            referencedColumns: ["secuencia_id"]
          },
          {
            foreignKeyName: "secuencias_subtipos_estrofa_secuencia_id_fkey"
            columns: ["secuencia_id"]
            isOneToOne: false
            referencedRelation: "secuencias_metricas"
            referencedColumns: ["secuencia_id"]
          },
          {
            foreignKeyName: "secuencias_subtipos_estrofa_subtipo_estrofa_id_fkey"
            columns: ["subtipo_estrofa_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
        ]
      }
      tradiciones_metricas: {
        Row: {
          activo: boolean
          ambito_geografico: string | null
          created_at: string
          created_by: string | null
          descripcion: string | null
          nombre: string
          orden: number | null
          periodo_desde: number | null
          periodo_hasta: number | null
          slug: string
          tradicion_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          ambito_geografico?: string | null
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          nombre: string
          orden?: number | null
          periodo_desde?: number | null
          periodo_hasta?: number | null
          slug: string
          tradicion_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          activo?: boolean
          ambito_geografico?: string | null
          created_at?: string
          created_by?: string | null
          descripcion?: string | null
          nombre?: string
          orden?: number | null
          periodo_desde?: number | null
          periodo_hasta?: number | null
          slug?: string
          tradicion_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tradiciones_metricas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "tradiciones_metricas_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
        ]
      }
      traslados_observaciones_caracterizacion: {
        Row: {
          caracterizacion_rango_id: string
          comentario_id: string
          obra_id: string
          origen: NonNullable<Json>
          trasladado_en: string
          trasladado_por: string
        }
        ComputedFields: never
        Insert: {
          caracterizacion_rango_id: string
          comentario_id: string
          obra_id: string
          origen: NonNullable<Json>
          trasladado_en?: string
          trasladado_por: string
        }
        Update: {
          caracterizacion_rango_id?: string
          comentario_id?: string
          obra_id?: string
          origen?: NonNullable<Json>
          trasladado_en?: string
          trasladado_por?: string
        }
        Relationships: [
          {
            foreignKeyName: "traslados_observaciones_caracterizacion_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "traslados_observaciones_caracterizacion_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "traslados_observaciones_caracterizacion_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "traslados_observaciones_caracterizacion_trasladado_por_fkey"
            columns: ["trasladado_por"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
        ]
      }
      variedades_arquitectura: {
        Row: {
          activo: boolean
          arquitectura_id: string
          created_at: string
          descripcion: string | null
          esquema_metrico_id: string
          esquema_rima_id: string
          modalidad: string
          nombre: string
          orden: number | null
          origen_termino_id: string | null
          slug: string
          updated_at: string
          variedad_id: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          arquitectura_id: string
          created_at?: string
          descripcion?: string | null
          esquema_metrico_id: string
          esquema_rima_id: string
          modalidad?: string
          nombre: string
          orden?: number | null
          origen_termino_id?: string | null
          slug: string
          updated_at?: string
          variedad_id?: string
        }
        Update: {
          activo?: boolean
          arquitectura_id?: string
          created_at?: string
          descripcion?: string | null
          esquema_metrico_id?: string
          esquema_rima_id?: string
          modalidad?: string
          nombre?: string
          orden?: number | null
          origen_termino_id?: string | null
          slug?: string
          updated_at?: string
          variedad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "variedades_arquitectura_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_forma"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "variedades_arquitectura_arquitectura_id_fkey"
            columns: ["arquitectura_id"]
            isOneToOne: false
            referencedRelation: "arquitecturas_reglas_longitud"
            referencedColumns: ["arquitectura_id"]
          },
          {
            foreignKeyName: "variedades_arquitectura_esquema_metrico_id_fkey"
            columns: ["esquema_metrico_id"]
            isOneToOne: false
            referencedRelation: "esquemas_metricos"
            referencedColumns: ["esquema_metrico_id"]
          },
          {
            foreignKeyName: "variedades_arquitectura_esquema_rima_id_fkey"
            columns: ["esquema_rima_id"]
            isOneToOne: false
            referencedRelation: "esquemas_rima"
            referencedColumns: ["esquema_rima_id"]
          },
          {
            foreignKeyName: "variedades_arquitectura_origen_termino_id_fkey"
            columns: ["origen_termino_id"]
            isOneToOne: true
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
        ]
      }
      vocabularios: {
        Row: {
          activo: boolean | null
          arte_metrico: string | null
          bibliografia: string | null
          categoria: string
          created_at: string
          definicion: string | null
          ejemplo: string | null
          equivalencias: string[] | null
          etiqueta: string | null
          naturaleza_estrofica_id: string | null
          nivel: number | null
          numero_silabas: number | null
          orden: number | null
          patron_especifico: string | null
          tamanio_unidad_estrofica: number | null
          termino: string
          termino_id: string
          termino_padre_id: string | null
          tipo_forma: string | null
          tipo_rima_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean | null
          arte_metrico?: string | null
          bibliografia?: string | null
          categoria: string
          created_at?: string
          definicion?: string | null
          ejemplo?: string | null
          equivalencias?: string[] | null
          etiqueta?: string | null
          naturaleza_estrofica_id?: string | null
          nivel?: number | null
          numero_silabas?: number | null
          orden?: number | null
          patron_especifico?: string | null
          tamanio_unidad_estrofica?: number | null
          termino: string
          termino_id?: string
          termino_padre_id?: string | null
          tipo_forma?: string | null
          tipo_rima_id?: string | null
          updated_at?: string
        }
        Update: {
          activo?: boolean | null
          arte_metrico?: string | null
          bibliografia?: string | null
          categoria?: string
          created_at?: string
          definicion?: string | null
          ejemplo?: string | null
          equivalencias?: string[] | null
          etiqueta?: string | null
          naturaleza_estrofica_id?: string | null
          nivel?: number | null
          numero_silabas?: number | null
          orden?: number | null
          patron_especifico?: string | null
          tamanio_unidad_estrofica?: number | null
          termino?: string
          termino_id?: string
          termino_padre_id?: string | null
          tipo_forma?: string | null
          tipo_rima_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vocabularios_naturaleza_estrofica_id_fkey"
            columns: ["naturaleza_estrofica_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "vocabularios_termino_padre_id_fkey"
            columns: ["termino_padre_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "vocabularios_tipo_rima_id_fkey"
            columns: ["tipo_rima_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
        ]
      }
    }
    Views: {
      anotacion_elecciones_resueltas: {
        Row: {
          anotacion_id: string | null
          created_at: string | null
          dimension: string | null
          eleccion_id: string | null
          esquema_metrico_id: string | null
          esquema_rima_id: string | null
          grupo_eleccion_id: string | null
          metro_id: string | null
          observaciones: string | null
          opcion_eleccion_id: string | null
          posicion_unidad: number | null
          realizacion_id: string | null
          repeticion_id: string | null
          seccion_id: string | null
          seccion_tratada_id: string | null
          valor_rasgo_id: string | null
          valor_texto: string | null
          variedad_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "anotacion_elecciones_anotacion_id_fkey"
            columns: ["anotacion_id"]
            isOneToOne: false
            referencedRelation: "anotaciones_metricas"
            referencedColumns: ["anotacion_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_esquema_metrico_id_fkey"
            columns: ["esquema_metrico_id"]
            isOneToOne: false
            referencedRelation: "esquemas_metricos"
            referencedColumns: ["esquema_metrico_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_esquema_rima_id_fkey"
            columns: ["esquema_rima_id"]
            isOneToOne: false
            referencedRelation: "esquemas_rima"
            referencedColumns: ["esquema_rima_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_metro_id_fkey"
            columns: ["metro_id"]
            isOneToOne: false
            referencedRelation: "metros"
            referencedColumns: ["metro_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_realizacion_id_fkey"
            columns: ["realizacion_id"]
            isOneToOne: false
            referencedRelation: "anotacion_realizaciones"
            referencedColumns: ["realizacion_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_repeticion_id_fkey"
            columns: ["repeticion_id"]
            isOneToOne: false
            referencedRelation: "repeticiones_metricas"
            referencedColumns: ["repeticion_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_seccion_id_fkey"
            columns: ["seccion_id"]
            isOneToOne: false
            referencedRelation: "estructuras_secciones"
            referencedColumns: ["seccion_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_seccion_tratada_id_fkey"
            columns: ["seccion_tratada_id"]
            isOneToOne: false
            referencedRelation: "estructuras_secciones"
            referencedColumns: ["seccion_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_valor_rasgo_id_fkey"
            columns: ["valor_rasgo_id"]
            isOneToOne: false
            referencedRelation: "rasgo_valores"
            referencedColumns: ["valor_id"]
          },
          {
            foreignKeyName: "anotacion_elecciones_variedad_id_fkey"
            columns: ["variedad_id"]
            isOneToOne: false
            referencedRelation: "variedades_arquitectura"
            referencedColumns: ["variedad_id"]
          },
        ]
      }
      arquitecturas_reglas_longitud: {
        Row: {
          arquitectura_id: string | null
          arquitectura_nombre: string | null
          desplazamientos: number[] | null
          explicacion: string | null
          minimo_versos: number | null
          modulo_versos: number | null
          origen: string | null
          residuo_versos: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      cuadros_estructura: {
        Row: {
          created_at: string | null
          cuadro_id: string | null
          cuadro_num: number | null
          jornada_id: string | null
          jornada_num: number | null
          obra_id: string | null
          updated_at: string | null
          v_fin: number | null
          v_ini: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "cuadros_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "cuadros_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "cuadros_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
        ]
      }
      grupos_eleccion_metrica_resueltos: {
        Row: {
          activo: boolean | null
          alcance: string | null
          arquitectura_id: string | null
          ayuda_editor: string | null
          created_at: string | null
          define_norma: boolean | null
          dimension: string | null
          grupo_eleccion_id: string | null
          nombre: string | null
          orden: number | null
          permite_aplicar_global: boolean | null
          rasgo_id: string | null
          seccion_id: string | null
          seccion_tratada_id: string | null
          selecciones_max: number | null
          selecciones_min: number | null
          slug: string | null
          solo_si_tipo_rima_id: string | null
          tipo_control: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      obras_consulta_publica: {
        Row: {
          dataciones: Json | null
          editor_asignado: string | null
          estado: string | null
          fecha_fin_metadrama: number | null
          fecha_fin_trad: number | null
          fecha_inicio_metadrama: number | null
          fecha_inicio_trad: number | null
          genero_id: string | null
          obra_id: string | null
          slug: string | null
          titulo: string | null
          total_versos: number | null
          updated_at: string | null
          visible_publico: boolean | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "fichas_completas_editor_asignado_fkey"
            columns: ["editor_asignado"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "fichas_completas_estado_fkey"
            columns: ["estado"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "obras_genero_id_fkey"
            columns: ["genero_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
        ]
      }
      obras_editoriales: {
        Row: {
          autor_ficha_publico: string | null
          autores: string[] | null
          bibliografia: string | null
          corpus: string[] | null
          created_at: string | null
          dataciones: Json | null
          edicion: string | null
          editor_asignado: string | null
          estado: string | null
          fecha_asignacion: string | null
          fecha_cambio_estado: string | null
          fecha_fin_metadrama: number | null
          fecha_fin_trad: number | null
          fecha_inicio_metadrama: number | null
          fecha_inicio_trad: number | null
          fecha_publicacion: string | null
          fuente_fecha: string | null
          genero_id: string | null
          genero_literal: string | null
          importacion_id: string | null
          importado_por: string | null
          inicio_elaboracion: string | null
          obra_id: string | null
          observaciones: string | null
          procedencia_registro: string | null
          sin_eventos_sobrenaturales: boolean | null
          sin_figuras_donaire: boolean | null
          sin_personajes_sobrenaturales: boolean | null
          slug: string | null
          tipo_ficha: string | null
          titulo: string | null
          titulo_normalizado: string | null
          total_versos: number | null
          updated_at: string | null
          variantes_titulo: string[] | null
          visible_publico: boolean | null
        }
        ComputedFields: never
        Insert: {
          autor_ficha_publico?: string | null
          autores?: string[] | null
          bibliografia?: string | null
          corpus?: string[] | null
          created_at?: string | null
          dataciones?: Json | null
          edicion?: string | null
          editor_asignado?: string | null
          estado?: string | null
          fecha_asignacion?: string | null
          fecha_cambio_estado?: string | null
          fecha_fin_metadrama?: number | null
          fecha_fin_trad?: number | null
          fecha_inicio_metadrama?: number | null
          fecha_inicio_trad?: number | null
          fecha_publicacion?: string | null
          fuente_fecha?: string | null
          genero_id?: string | null
          genero_literal?: string | null
          importacion_id?: string | null
          importado_por?: string | null
          inicio_elaboracion?: string | null
          obra_id?: string | null
          observaciones?: string | null
          procedencia_registro?: string | null
          sin_eventos_sobrenaturales?: boolean | null
          sin_figuras_donaire?: boolean | null
          sin_personajes_sobrenaturales?: boolean | null
          slug?: string | null
          tipo_ficha?: string | null
          titulo?: string | null
          titulo_normalizado?: string | null
          total_versos?: number | null
          updated_at?: string | null
          variantes_titulo?: string[] | null
          visible_publico?: boolean | null
        }
        Update: {
          autor_ficha_publico?: string | null
          autores?: string[] | null
          bibliografia?: string | null
          corpus?: string[] | null
          created_at?: string | null
          dataciones?: Json | null
          edicion?: string | null
          editor_asignado?: string | null
          estado?: string | null
          fecha_asignacion?: string | null
          fecha_cambio_estado?: string | null
          fecha_fin_metadrama?: number | null
          fecha_fin_trad?: number | null
          fecha_inicio_metadrama?: number | null
          fecha_inicio_trad?: number | null
          fecha_publicacion?: string | null
          fuente_fecha?: string | null
          genero_id?: string | null
          genero_literal?: string | null
          importacion_id?: string | null
          importado_por?: string | null
          inicio_elaboracion?: string | null
          obra_id?: string | null
          observaciones?: string | null
          procedencia_registro?: string | null
          sin_eventos_sobrenaturales?: boolean | null
          sin_figuras_donaire?: boolean | null
          sin_personajes_sobrenaturales?: boolean | null
          slug?: string | null
          tipo_ficha?: string | null
          titulo?: string | null
          titulo_normalizado?: string | null
          total_versos?: number | null
          updated_at?: string | null
          variantes_titulo?: string[] | null
          visible_publico?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "fichas_completas_editor_asignado_fkey"
            columns: ["editor_asignado"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "importaciones_metricas_importado_por_fkey"
            columns: ["importado_por"]
            isOneToOne: false
            referencedRelation: "editores"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "obras_genero_id_fkey"
            columns: ["genero_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
        ]
      }
      opciones_eleccion_metrica: {
        Row: {
          activo: boolean | null
          created_at: string | null
          descripcion: string | null
          esquema_metrico_id: string | null
          esquema_rima_id: string | null
          extension_desde_seccion_id: string | null
          grupo_eleccion_id: string | null
          materializa_seccion_id: string | null
          metro_id: string | null
          nombre: string | null
          opcion_eleccion_id: string | null
          orden: number | null
          posicion_unidad: number | null
          rasgo_id: string | null
          repeticion_id: string | null
          seccion_id: string | null
          slug: string | null
          updated_at: string | null
          valor_rasgo_id: string | null
          variedad_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      preguntas_metricas: {
        Row: {
          activo: boolean | null
          alcance: string | null
          arquitectura_id: string | null
          ayuda_editor: string | null
          created_at: string | null
          define_norma: boolean | null
          dimension: string | null
          grupo_eleccion_id: string | null
          heredada_de: string | null
          orden: number | null
          permite_aplicar_global: boolean | null
          rasgo_id: string | null
          seccion_id: string | null
          seccion_tratada_id: string | null
          selecciones_max: number | null
          selecciones_min: number | null
          slug: string | null
          solo_si_tipo_rima_id: string | null
          tipo_control: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      propuesta_elecciones_secuencia: {
        Row: {
          alcance: string | null
          grupo_eleccion_id: string | null
          opcion_eleccion_id: string | null
          origen: string | null
          pregunta: string | null
          respuesta: string | null
          secuencia_id: string | null
          unidad_v_fin: number | null
          unidad_v_ini: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      propuesta_metrica_secuencia: {
        Row: {
          arquitectura_propuesta: string | null
          arquitectura_propuesta_id: string | null
          detalle: string | null
          estrofa_tipo_id: string | null
          forma_propuesta: string | null
          forma_propuesta_id: string | null
          heredado_de: string | null
          longitud_compatible: boolean | null
          motivo_revision: string | null
          obra_id: string | null
          secuencia_id: string | null
          termino_legado: string | null
          v_fin: number | null
          v_ini: number | null
          via: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "secuencias_metricas_estrofa_tipo_id_fkey"
            columns: ["estrofa_tipo_id"]
            isOneToOne: false
            referencedRelation: "vocabularios"
            referencedColumns: ["termino_id"]
          },
          {
            foreignKeyName: "secuencias_metricas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "secuencias_metricas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_consulta_publica"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "secuencias_metricas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras_editoriales"
            referencedColumns: ["obra_id"]
          },
        ]
      }
    }
    Functions: {
      admite_disposicion_quebrados: {
        Args: { p_arquitectura: string; p_medidas: Json }
        Returns: boolean
      }
      analisis_obra_publico_json: { Args: { p_obra_id: string }; Returns: Json }
      anotacion_afirma_tipo_rima:
        | { Args: { p_anotacion: string; p_tipo: string }; Returns: boolean }
        | {
            Args: {
              p_anotacion: string
              p_realizacion: string
              p_seccion: string
              p_tipo: string
            }
            Returns: boolean
          }
      arquitectura_declara_norma: {
        Args: { p_arquitectura_id: string }
        Returns: boolean
      }
      auth_is_admin_or_ip: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      auth_obra_es_detallada: { Args: { p_obra: string }; Returns: boolean }
      auth_puede_consultar_importacion: {
        Args: { p_obra: string }
        Returns: boolean
      }
      auth_puede_editar_obra: { Args: { p_obra_id: string }; Returns: boolean }
      auth_puede_importar_metrica: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      auth_puede_ver_obra: { Args: { p_obra_id: string }; Returns: boolean }
      auth_respeta_limite_minima: { Args: { p_obra: string }; Returns: boolean }
      autor_ficha_artefacto_json: {
        Args: { p_alcance: string; p_autor_id: string }
        Returns: Json
      }
      autores_de_obra_editorial: { Args: { p_obra: string }; Returns: string[] }
      buscar_obras_para_relacion: {
        Args: { p_obra: string; p_texto: string }
        Returns: {
          autores: string[]
          genero: string
          obra_id: string
          titulo: string
        }[]
      }
      can_view_obra_ficha_publica: {
        Args: { p_include_hidden?: boolean; p_obra_id: string }
        Returns: boolean
      }
      capacidades_importador_metrico: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      catalogo_metrico_publico: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      coincidencias_importacion_metrica: {
        Args: { p_titulo: string }
        Returns: {
          autores: string[]
          obra_id: string
          tipo_ficha: string
          titulo: string
        }[]
      }
      comprobar_destino_minimo: {
        Args: { p_destino: Json }
        Returns: undefined
      }
      comprobar_disposiciones_quebrados: {
        Args: { p_anotacion: string }
        Returns: undefined
      }
      comprobar_numeracion_minima: {
        Args: { p_datos: Json; p_original: Json }
        Returns: Json
      }
      comprobar_origen_minimo: {
        Args: { p_desplazamientos?: Json; p_fila: Json; p_original: Json }
        Returns: undefined
      }
      comprobar_rima_de_copla_real: {
        Args: { p_anotacion: string }
        Returns: undefined
      }
      consultar_importacion_metrica: {
        Args: { p_importacion: string }
        Returns: Json
      }
      contar_obras_con_datos_metricos: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      corpus_comparativas_artefacto_json: {
        Args: { p_alcance: string }
        Returns: Json
      }
      desplazamiento_jornada_minima: {
        Args: { p_desplazamientos: Json; p_jornada: number }
        Returns: number
      }
      destino_importacion_metrica: { Args: { p_obra: string }; Returns: Json }
      detalle_adicional_valido: {
        Args: { detalle: Json; fin: number; inicio: number }
        Returns: boolean
      }
      editar_metrica_ficha_basica: {
        Args: {
          p_actor: string
          p_datos: Json
          p_importacion: string
          p_modificado_en: string
        }
        Returns: undefined
      }
      eliminar_ficha_basica: {
        Args: { p_confirmacion: string; p_importacion: string }
        Returns: Json
      }
      encargar_completa_desde_basica: {
        Args: { p_editor: string; p_obra: string }
        Returns: undefined
      }
      encargar_obra_desde_anotacion: {
        Args: { p_editor: string; p_obra: string; p_reutilizar: boolean }
        Returns: undefined
      }
      escribir_dataciones_obra: {
        Args: { p_dataciones: Json; p_obra: string }
        Returns: undefined
      }
      esquema_documento_minimo: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      esquema_extraccion_minima: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      establecer_permiso_importacion: {
        Args: { p_editor: string; p_permitir: boolean }
        Returns: undefined
      }
      ficha_claves_de_rima_realizada: {
        Args: { p_ficha: Json }
        Returns: string[]
      }
      ficha_publica_base_json: {
        Args: { p_include_hidden?: boolean; p_obra_id: string }
        Returns: Json
      }
      ficha_publica_construccion: { Args: { p_ficha: Json }; Returns: Json }
      ficha_publica_dominio_json: {
        Args: { p_include_hidden?: boolean; p_obra_id: string }
        Returns: Json
      }
      ficha_publica_enriquece_respuestas: {
        Args: { p_items: Json }
        Returns: Json
      }
      ficha_publica_json: {
        Args: { p_include_hidden?: boolean; p_obra_id: string }
        Returns: Json
      }
      final_acentual_de_secuencia: {
        Args: { p_anotacion: string }
        Returns: string
      }
      finalizar_recompute_datos_publicos: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      firma_de_eleccion: {
        Args: {
          e: Omit<
            Database["public"]["Tables"]["anotacion_elecciones"]["Row"],
            Database["public"]["Tables"]["anotacion_elecciones"]["ComputedFields"]
          >
        }
        Returns: string
      }
      formas_busqueda_de_la_ficha: {
        Args: { p_ficha: Json; p_formas: string[] }
        Returns: string[]
      }
      formas_de_la_obra: {
        Args: { p_obra_id: string }
        Returns: {
          arquitectura_id: string
          arquitectura_nombre: string
          arquitectura_slug: string
          forma_nombre: string
          forma_slug: string
          n_versos: number
          secuencia_id: string
          tipo_forma: string
          v_fin: number
          v_ini: number
        }[]
      }
      generos_desde_intervencion_femenina: {
        Args: { valor: string }
        Returns: string[]
      }
      generos_intervinientes_validos: {
        Args: { valores: string[] }
        Returns: boolean
      }
      gestionar_asignaciones_lote: {
        Args: { p_destino: string; p_obras: Json; p_operacion: string }
        Returns: number
      }
      gestionar_corpus: {
        Args: {
          p_codigo: string
          p_nombre?: string
          p_obras?: string[]
          p_operacion: string
        }
        Returns: undefined
      }
      gestionar_listado_relaciones: {
        Args: {
          p_estado?: string
          p_id?: string
          p_pagina?: number
          p_texto?: string
          p_vista: string
        }
        Returns: Json
      }
      get_autor_publico: { Args: { p_slug: string }; Returns: Json }
      get_autores_listado_publico: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_catalogo_formas_publicas: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_equipo_publico: { Args: Record<PropertyKey, never>; Returns: Json }
      get_forma_metrica_publica: { Args: { p_slug: string }; Returns: Json }
      get_forma_metrica_publica_jerarquica: {
        Args: { p_slug: string }
        Returns: Json
      }
      get_obra_comentarios_publicos: {
        Args: { p_include_hidden?: boolean; p_obra_id: string }
        Returns: Json
      }
      get_obra_ficha_publica: {
        Args: { p_include_hidden?: boolean; p_obra_id: string }
        Returns: Json
      }
      get_obra_ficha_publica_base_without_slugs: {
        Args: { p_include_hidden?: boolean; p_obra_id: string }
        Returns: Json
      }
      get_obra_relaciones_publicas: {
        Args: { p_obra: string; p_vista_previa?: boolean }
        Returns: Json
      }
      get_portada_publica: {
        Args: { p_obra_destacada_id: string }
        Returns: Json
      }
      guardar_anotacion_metrica: { Args: { p_datos: Json }; Returns: string }
      guardar_artefacto_publico: {
        Args: {
          p_alcance: string
          p_clave: string
          p_entidad_id: string
          p_payload: Json
          p_tipo: string
          p_version_esquema?: number
        }
        Returns: undefined
      }
      guardar_autoria_global_previa: {
        Args: { p_obra: string; p_propuestas: Json }
        Returns: undefined
      }
      guardar_ficha_basica: {
        Args: {
          p_autor: string
          p_coincidencias_revisadas?: string[]
          p_datos: Json
          p_entrada_original: Json
          p_obra?: string
          p_peticion: string
        }
        Returns: Json
      }
      iniciar_completa_desde_basica: {
        Args: { p_edicion: string; p_obra: string; p_reutilizar: boolean }
        Returns: undefined
      }
      iniciar_desde_anotacion_privado: {
        Args: { p_edicion: string; p_obra: string; p_reutilizar: boolean }
        Returns: undefined
      }
      iniciar_ficha_completa: {
        Args: { p_editor?: string; p_iniciar?: boolean; p_obra: string }
        Returns: undefined
      }
      iniciar_ficha_completa_sin_basica: {
        Args: { p_editor?: string; p_iniciar?: boolean; p_obra: string }
        Returns: undefined
      }
      intervencion_femenina_desde_generos: {
        Args: { valores: string[] }
        Returns: string
      }
      listar_corpus_gestion: { Args: Record<PropertyKey, never>; Returns: Json }
      listar_fichas_basicas: { Args: { p_desde?: number }; Returns: Json }
      listar_relaciones_editoriales: {
        Args: { p_obra?: string }
        Returns: Json
      }
      localizar_importacion_metrica: {
        Args: { p_obra: string }
        Returns: string
      }
      longitud_encaja_en_regla: {
        Args: {
          p_desplazamientos: number[]
          p_minimo: number
          p_modulo: number
          p_residuo: number
          p_versos: number
        }
        Returns: boolean
      }
      marcar_arquitectura_metrica_principal: {
        Args: { p_arquitectura_id: string }
        Returns: undefined
      }
      mark_public_data_dirty_for_autor: {
        Args: { p_autor_id: string }
        Returns: undefined
      }
      mark_public_data_dirty_for_obra: {
        Args: { p_obra_id: string }
        Returns: undefined
      }
      metadrama_slugify: { Args: { value: string }; Returns: string }
      mutar_relacion_obra: {
        Args: { p_accion: string; p_datos: Json }
        Returns: Json
      }
      next_autores_slug: {
        Args: { base: string; current_autor_id: string }
        Returns: string
      }
      next_obras_slug: {
        Args: { base: string; current_obra_id: string }
        Returns: string
      }
      normalizar_titulo_importacion: {
        Args: { p_titulo: string }
        Returns: string
      }
      numero_efectivo_from_perfil: { Args: { p_perfil: Json }; Returns: number }
      obra_de_anotacion: { Args: { p_anotacion_id: string }; Returns: string }
      obra_publica_visible: { Args: { p_obra_id: string }; Returns: boolean }
      obra_publicada_asignada: {
        Args: { p_obra_id: string; p_user: string }
        Returns: boolean
      }
      obtener_catalogo_demarcador: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      opciones_eleccion_derivadas: {
        Args: Record<PropertyKey, never>
        Returns: {
          descripcion: string
          esquema_metrico_id: string
          esquema_rima_id: string
          etiqueta: string
          extension_desde_seccion_id: string
          grupo_eleccion_id: string
          materializa_seccion_id: string
          metro_id: string
          orden: number
          posicion_unidad: number
          repeticion_id: string
          seccion_id: string
          valor_rasgo_id: string
          variedad_id: string
        }[]
      }
      ordenar_generos_intervinientes: {
        Args: { valores: string[] }
        Returns: string[]
      }
      perfil_artefacto_obra_rango: {
        Args: {
          p_nivel?: string
          p_obra_id: string
          p_v_fin?: number
          p_v_ini?: number
        }
        Returns: Json
      }
      perfil_formas_hijos_rango: {
        Args: { p_obra_id: string; p_v_fin?: number; p_v_ini?: number }
        Returns: Json
      }
      perfil_formas_rango: {
        Args: { p_obra_id: string; p_v_fin: number; p_v_ini: number }
        Returns: Json
      }
      perfil_metrico_unidades: {
        Args: Record<PropertyKey, never>
        Returns: {
          autor_id: string
          jornada_id: string
          jornada_v_fin: number
          jornada_v_ini: number
          obra_id: string
          scope: string
        }[]
      }
      plan_recompute_datos_publicos: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      preguntas_que_ofrecen_una_definitoria: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      propuestas_anotacion_previa: {
        Args: { p_obra: string }
        Returns: {
          arquitectura: string
          forma: string
          secuencia_id: string
          v_fin: number
          v_ini: number
        }[]
      }
      propuestas_metricas_de_basica: {
        Args: { p_obra: string }
        Returns: {
          arquitectura: string
          forma: string
          secuencia_id: string
        }[]
      }
      prosa_localizacion_valida: {
        Args: { p_anterior: number; p_posterior: number; p_secuencia: string }
        Returns: boolean
      }
      puede_proponer_relacion: { Args: { p_obra: string }; Returns: boolean }
      recompute_all: { Args: Record<PropertyKey, never>; Returns: undefined }
      recompute_artefactos_autor: {
        Args: { p_autor_id: string }
        Returns: undefined
      }
      recompute_artefactos_globales: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      recompute_artefactos_obra: {
        Args: { p_obra_id: string }
        Returns: undefined
      }
      recompute_autor_artefactos_global: {
        Args: { p_autor_id: string }
        Returns: undefined
      }
      recompute_autor_resumen: {
        Args: { p_autor_id: string }
        Returns: undefined
      }
      recompute_obra_artefactos_global: {
        Args: { p_obra_id: string }
        Returns: undefined
      }
      recompute_obra_resumen: {
        Args: { p_obra_id: string }
        Returns: undefined
      }
      recompute_obra_resumen_estructura: {
        Args: { p_obra_id: string }
        Returns: undefined
      }
      recompute_obra_resumen_metricas: {
        Args: { p_obra_id: string }
        Returns: undefined
      }
      recompute_obra_y_autores: {
        Args: { p_obra_id: string }
        Returns: undefined
      }
      recompute_vocabulario_arte_metrico: {
        Args: { p_estrofa_tipo_id: string }
        Returns: undefined
      }
      recuento_final_acentual_autor: {
        Args: { p_alcance: string; p_autor: string }
        Returns: Json
      }
      regla_longitud_arquitectura_metrica: {
        Args: { p_arquitectura_id: string }
        Returns: {
          desplazamientos: number[]
          explicacion: string
          minimo_versos: number
          modulo_versos: number
          origen: string
          residuo_versos: number
        }[]
      }
      resolve_obra_id_for_atribucion: {
        Args: { p_atribucion_id: string }
        Returns: string
      }
      resolve_obra_id_for_grupo_atribucion: {
        Args: { p_jornada_id: string; p_obra_id: string }
        Returns: string
      }
      resumen_estadistico_json: { Args: { p_valores: number[] }; Returns: Json }
      trasladar_observaciones_a_comentarios: {
        Args: { p_caracterizaciones: string[]; p_responsable: string }
        Returns: number
      }
      validar_estructura_anotacion: {
        Args: { p_secuencia_id: string }
        Returns: undefined
      }
      vocabulario_metrico_publico: {
        Args: Record<PropertyKey, never>
        Returns: {
          categoria: string
          etiqueta: string
          nivel: number
          orden: number
          termino: string
          termino_id: string
          termino_padre_id: string
          tipo_forma: string
        }[]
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
