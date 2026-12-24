
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "accesos_soporte": {
                  Row: {
                    "creado_en": string,"hasta": string,"negocio_id": string,"otorgado_por": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"hasta": string,"negocio_id": string,"otorgado_por"?: string | null
                  }
                  Update: {
                    "creado_en"?: string,"hasta"?: string,"negocio_id"?: string,"otorgado_por"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "accesos_soporte_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: true
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"articulos": {
                  Row: {
                    "activo": boolean,"categoria": string | null,"descripcion": string | null,"id": string,"negocio_id": string,"nombre": string,"orden": number,"precio": number,"receta": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"categoria"?: string | null,"descripcion"?: string | null,"id"?: string,"negocio_id": string,"nombre": string,"orden"?: number,"precio": number,"receta"?: NonNullable<Json>
                  }
                  Update: {
                    "activo"?: boolean,"categoria"?: string | null,"descripcion"?: string | null,"id"?: string,"negocio_id"?: string,"nombre"?: string,"orden"?: number,"precio"?: number,"receta"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "articulos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"campana_envios": {
                  Row: {
                    "campana_id": string,"cliente_id": string,"cupon": string | null,"enviado_en": string | null,"id": string,"mensaje": string,"negocio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "campana_id": string,"cliente_id": string,"cupon"?: string | null,"enviado_en"?: string | null,"id"?: string,"mensaje": string,"negocio_id": string
                  }
                  Update: {
                    "campana_id"?: string,"cliente_id"?: string,"cupon"?: string | null,"enviado_en"?: string | null,"id"?: string,"mensaje"?: string,"negocio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "campana_envios_campana_id_negocio_id_fkey"
      columns: ["campana_id","negocio_id"]
isOneToOne: false
      referencedRelation: "campanas"
      referencedColumns: ["id","negocio_id"]
    },{
      foreignKeyName: "campana_envios_cliente_id_negocio_id_fkey"
      columns: ["cliente_id","negocio_id"]
isOneToOne: false
      referencedRelation: "clientes"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"campanas": {
                  Row: {
                    "automatica": boolean,"creada_en": string,"creada_por": string | null,"descuento": number | null,"dias": number | null,"enviar_en": string,"id": string,"negocio_id": string,"nombre": string,"publico": string,"texto": string
                  }
                  ComputedFields: never
                  Insert: {
                    "automatica"?: boolean,"creada_en"?: string,"creada_por"?: string | null,"descuento"?: number | null,"dias"?: number | null,"enviar_en"?: string,"id"?: string,"negocio_id": string,"nombre": string,"publico": string,"texto": string
                  }
                  Update: {
                    "automatica"?: boolean,"creada_en"?: string,"creada_por"?: string | null,"descuento"?: number | null,"dias"?: number | null,"enviar_en"?: string,"id"?: string,"negocio_id"?: string,"nombre"?: string,"publico"?: string,"texto"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "campanas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"citas": {
                  Row: {
                    "acepta": boolean,"creado_en": string,"creado_por": string | null,"estado": string,"fecha": string,"fin": string | null,"hora": string,"id": string,"inicio": string | null,"minutos": number,"negocio_id": string,"nombre": string,"notas": string,"precio": number,"recordada": boolean,"servicio_id": string | null,"telefono": string
                  }
                  ComputedFields: never
                  Insert: {
                    "acepta"?: boolean,"creado_en"?: string,"creado_por"?: string | null,"estado"?: string,"fecha": string,"fin"?: never,"hora": string,"id"?: string,"inicio"?: never,"minutos": number,"negocio_id": string,"nombre": string,"notas"?: string,"precio": number,"recordada"?: boolean,"servicio_id"?: string | null,"telefono": string
                  }
                  Update: {
                    "acepta"?: boolean,"creado_en"?: string,"creado_por"?: string | null,"estado"?: string,"fecha"?: string,"fin"?: never,"hora"?: string,"id"?: string,"inicio"?: never,"minutos"?: number,"negocio_id"?: string,"nombre"?: string,"notas"?: string,"precio"?: number,"recordada"?: boolean,"servicio_id"?: string | null,"telefono"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "citas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "citas_servicio_id_negocio_id_fkey"
      columns: ["servicio_id","negocio_id"]
isOneToOne: false
      referencedRelation: "servicios"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"clientes": {
                  Row: {
                    "acepta": boolean,"creado_en": string,"cumple": string | null,"id": string,"negocio_id": string,"nombre": string,"resena_pedida": string | null,"sellos_usados": number,"telefono": string
                  }
                  ComputedFields: never
                  Insert: {
                    "acepta"?: boolean,"creado_en"?: string,"cumple"?: string | null,"id"?: string,"negocio_id": string,"nombre": string,"resena_pedida"?: string | null,"sellos_usados"?: number,"telefono": string
                  }
                  Update: {
                    "acepta"?: boolean,"creado_en"?: string,"cumple"?: string | null,"id"?: string,"negocio_id"?: string,"nombre"?: string,"resena_pedida"?: string | null,"sellos_usados"?: number,"telefono"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "clientes_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"cupones": {
                  Row: {
                    "cliente_id": string,"codigo": string,"descuento": number,"id": string,"motivo": string,"negocio_id": string,"usado": string | null,"vence": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cliente_id": string,"codigo": string,"descuento": number,"id"?: string,"motivo": string,"negocio_id": string,"usado"?: string | null,"vence": string
                  }
                  Update: {
                    "cliente_id"?: string,"codigo"?: string,"descuento"?: number,"id"?: string,"motivo"?: string,"negocio_id"?: string,"usado"?: string | null,"vence"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cupones_cliente_id_negocio_id_fkey"
      columns: ["cliente_id","negocio_id"]
isOneToOne: false
      referencedRelation: "clientes"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                },"equipo_deep": {
                  Row: {
                    "creado_en": string,"nombre": string,"usuario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"nombre": string,"usuario_id": string
                  }
                  Update: {
                    "creado_en"?: string,"nombre"?: string,"usuario_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"eventos": {
                  Row: {
                    "accion": string,"creado_en": string,"detalle": NonNullable<Json>,"id": number,"negocio_id": string,"usuario_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accion": string,"creado_en"?: string,"detalle"?: NonNullable<Json>,"id"?: never,"negocio_id": string,"usuario_id"?: string | null
                  }
                  Update: {
                    "accion"?: string,"creado_en"?: string,"detalle"?: NonNullable<Json>,"id"?: never,"negocio_id"?: string,"usuario_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "eventos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"facturas": {
                  Row: {
                    "archivo": string | null,"creado_en": string,"creado_por": string | null,"datos": NonNullable<Json>,"en_caja": boolean,"fecha": string | null,"id": string,"moneda": string | null,"negocio_id": string,"numero": string | null,"origen": string,"proveedor": string | null,"total": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "archivo"?: string | null,"creado_en"?: string,"creado_por"?: string | null,"datos": NonNullable<Json>,"en_caja"?: boolean,"fecha"?: string | null,"id"?: string,"moneda"?: string | null,"negocio_id": string,"numero"?: string | null,"origen": string,"proveedor"?: string | null,"total"?: number | null
                  }
                  Update: {
                    "archivo"?: string | null,"creado_en"?: string,"creado_por"?: string | null,"datos"?: NonNullable<Json>,"en_caja"?: boolean,"fecha"?: string | null,"id"?: string,"moneda"?: string | null,"negocio_id"?: string,"numero"?: string | null,"origen"?: string,"proveedor"?: string | null,"total"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "facturas_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"horarios": {
                  Row: {
                    "abre": string,"cierra": string,"dia": number,"id": string,"negocio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "abre": string,"cierra": string,"dia": number,"id"?: string,"negocio_id": string
                  }
                  Update: {
                    "abre"?: string,"cierra"?: string,"dia"?: number,"id"?: string,"negocio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "horarios_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"invitaciones": {
                  Row: {
                    "aceptada_en": string | null,"aceptada_por": string | null,"creada_en": string,"creada_por": string,"id": string,"negocio_id": string,"nombre": string | null,"revocada": boolean,"rol": Database["public"]['Enums']["rol_miembro"],"token": string,"vence_en": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aceptada_en"?: string | null,"aceptada_por"?: string | null,"creada_en"?: string,"creada_por"?: string,"id"?: string,"negocio_id": string,"nombre"?: string | null,"revocada"?: boolean,"rol"?: Database["public"]['Enums']["rol_miembro"],"token"?: string,"vence_en"?: string
                  }
                  Update: {
                    "aceptada_en"?: string | null,"aceptada_por"?: string | null,"creada_en"?: string,"creada_por"?: string,"id"?: string,"negocio_id"?: string,"nombre"?: string | null,"revocada"?: boolean,"rol"?: Database["public"]['Enums']["rol_miembro"],"token"?: string,"vence_en"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitaciones_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"mensajes": {
                  Row: {
                    "creado_en": string,"enviado_en": string | null,"enviar_en": string,"error": string | null,"estado": string,"id": string,"intentos": number,"negocio_id": string,"parametros": NonNullable<Json>,"plantilla": string,"proveedor_id": string | null,"ref": string,"telefono": string,"texto": string,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"enviado_en"?: string | null,"enviar_en"?: string,"error"?: string | null,"estado"?: string,"id"?: string,"intentos"?: number,"negocio_id": string,"parametros"?: NonNullable<Json>,"plantilla": string,"proveedor_id"?: string | null,"ref": string,"telefono": string,"texto": string,"tipo": string
                  }
                  Update: {
                    "creado_en"?: string,"enviado_en"?: string | null,"enviar_en"?: string,"error"?: string | null,"estado"?: string,"id"?: string,"intentos"?: number,"negocio_id"?: string,"parametros"?: NonNullable<Json>,"plantilla"?: string,"proveedor_id"?: string | null,"ref"?: string,"telefono"?: string,"texto"?: string,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mensajes_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"miembros": {
                  Row: {
                    "correo": string | null,"creado_en": string,"negocio_id": string,"nombre": string | null,"rol": Database["public"]['Enums']["rol_miembro"],"usuario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "correo"?: string | null,"creado_en"?: string,"negocio_id": string,"nombre"?: string | null,"rol": Database["public"]['Enums']["rol_miembro"],"usuario_id": string
                  }
                  Update: {
                    "correo"?: string | null,"creado_en"?: string,"negocio_id"?: string,"nombre"?: string | null,"rol"?: Database["public"]['Enums']["rol_miembro"],"usuario_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "miembros_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"movimientos_caja": {
                  Row: {
                    "categoria": string | null,"concepto": string,"creado_en": string,"creado_por": string | null,"fecha": string,"id": string,"monto": number,"negocio_id": string,"origen": string,"ref": string | null,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "categoria"?: string | null,"concepto": string,"creado_en"?: string,"creado_por"?: string | null,"fecha"?: string,"id"?: string,"monto": number,"negocio_id": string,"origen"?: string,"ref"?: string | null,"tipo": string
                  }
                  Update: {
                    "categoria"?: string | null,"concepto"?: string,"creado_en"?: string,"creado_por"?: string | null,"fecha"?: string,"id"?: string,"monto"?: number,"negocio_id"?: string,"origen"?: string,"ref"?: string | null,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "movimientos_caja_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"negocios": {
                  Row: {
                    "avisos": NonNullable<Json>,"creado_en": string,"estado": Database["public"]['Enums']["estado_membresia"],"id": string,"nombre": string,"piloto_hasta": string | null,"slug": string,"telefono": string | null,"tipo": Database["public"]['Enums']["tipo_negocio"]
                  }
                  ComputedFields: never
                  Insert: {
                    "avisos"?: NonNullable<Json>,"creado_en"?: string,"estado"?: Database["public"]['Enums']["estado_membresia"],"id"?: string,"nombre": string,"piloto_hasta"?: string | null,"slug": string,"telefono"?: string | null,"tipo": Database["public"]['Enums']["tipo_negocio"]
                  }
                  Update: {
                    "avisos"?: NonNullable<Json>,"creado_en"?: string,"estado"?: Database["public"]['Enums']["estado_membresia"],"id"?: string,"nombre"?: string,"piloto_hasta"?: string | null,"slug"?: string,"telefono"?: string | null,"tipo"?: Database["public"]['Enums']["tipo_negocio"]
                  }
                  Relationships: [
                    
                  ]
                },"pagos": {
                  Row: {
                    "comprobante_electronico": string | null,"creado_en": string,"estado": string,"evento_id": string | null,"id": string,"metodo": string,"monto": number,"negocio_id": string,"nota": string | null,"periodo_hasta": string | null,"plan_id": string,"referencia": string,"reportado_por": string | null,"revisado_en": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "comprobante_electronico"?: string | null,"creado_en"?: string,"estado"?: string,"evento_id"?: string | null,"id"?: string,"metodo": string,"monto": number,"negocio_id": string,"nota"?: string | null,"periodo_hasta"?: string | null,"plan_id": string,"referencia": string,"reportado_por"?: string | null,"revisado_en"?: string | null
                  }
                  Update: {
                    "comprobante_electronico"?: string | null,"creado_en"?: string,"estado"?: string,"evento_id"?: string | null,"id"?: string,"metodo"?: string,"monto"?: number,"negocio_id"?: string,"nota"?: string | null,"periodo_hasta"?: string | null,"plan_id"?: string,"referencia"?: string,"reportado_por"?: string | null,"revisado_en"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pagos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pagos_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "planes"
      referencedColumns: ["id"]
    }
                  ]
                },"pedidos": {
                  Row: {
                    "acepta": boolean,"consumo": Json | null,"creado_en": string,"estado": string,"fecha": string,"hora": string,"id": string,"lineas": NonNullable<Json>,"negocio_id": string,"nombre": string,"notas": string,"telefono": string | null,"total": number
                  }
                  ComputedFields: never
                  Insert: {
                    "acepta"?: boolean,"consumo"?: Json | null,"creado_en"?: string,"estado"?: string,"fecha"?: string,"hora"?: string,"id"?: string,"lineas": NonNullable<Json>,"negocio_id": string,"nombre": string,"notas"?: string,"telefono"?: string | null,"total": number
                  }
                  Update: {
                    "acepta"?: boolean,"consumo"?: Json | null,"creado_en"?: string,"estado"?: string,"fecha"?: string,"hora"?: string,"id"?: string,"lineas"?: NonNullable<Json>,"negocio_id"?: string,"nombre"?: string,"notas"?: string,"telefono"?: string | null,"total"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "pedidos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"planes": {
                  Row: {
                    "activo": boolean,"descripcion": string,"id": string,"modulos": (string)[],"nombre": string,"orden": number,"precio": number,"usuarios": number
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"descripcion"?: string,"id": string,"modulos": (string)[],"nombre": string,"orden"?: number,"precio": number,"usuarios": number
                  }
                  Update: {
                    "activo"?: boolean,"descripcion"?: string,"id"?: string,"modulos"?: (string)[],"nombre"?: string,"orden"?: number,"precio"?: number,"usuarios"?: number
                  }
                  Relationships: [
                    
                  ]
                },"productos": {
                  Row: {
                    "actualizado": string,"clave": string,"existencias": number,"id": string,"minimo": number | null,"negocio_id": string,"nombre": string,"proveedor": string | null,"ultimo_costo": number | null,"unidad": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado"?: string,"clave": string,"existencias"?: number,"id"?: string,"minimo"?: number | null,"negocio_id": string,"nombre": string,"proveedor"?: string | null,"ultimo_costo"?: number | null,"unidad"?: string
                  }
                  Update: {
                    "actualizado"?: string,"clave"?: string,"existencias"?: number,"id"?: string,"minimo"?: number | null,"negocio_id"?: string,"nombre"?: string,"proveedor"?: string | null,"ultimo_costo"?: number | null,"unidad"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "productos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"respaldos": {
                  Row: {
                    "creado_en": string,"datos": NonNullable<Json>,"filas": number,"id": string,"motivo": string,"negocio_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"datos": NonNullable<Json>,"filas": number,"id"?: string,"motivo": string,"negocio_id": string
                  }
                  Update: {
                    "creado_en"?: string,"datos"?: NonNullable<Json>,"filas"?: number,"id"?: string,"motivo"?: string,"negocio_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "respaldos_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"servicios": {
                  Row: {
                    "activo": boolean,"id": string,"minutos": number,"negocio_id": string,"nombre": string,"precio": number
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"id"?: string,"minutos": number,"negocio_id": string,"nombre": string,"precio": number
                  }
                  Update: {
                    "activo"?: boolean,"id"?: string,"minutos"?: number,"negocio_id"?: string,"nombre"?: string,"precio"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "servicios_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: false
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    }
                  ]
                },"suscripciones": {
                  Row: {
                    "actualizada": string,"atrasada_desde": string | null,"borrar_desde": string | null,"cancelada_en": string | null,"metodo": string,"negocio_id": string,"plan_id": string,"proveedor_id": string | null,"proximo_cobro": string | null,"solo_lectura_desde": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizada"?: string,"atrasada_desde"?: string | null,"borrar_desde"?: string | null,"cancelada_en"?: string | null,"metodo"?: string,"negocio_id": string,"plan_id"?: string,"proveedor_id"?: string | null,"proximo_cobro"?: string | null,"solo_lectura_desde"?: string | null
                  }
                  Update: {
                    "actualizada"?: string,"atrasada_desde"?: string | null,"borrar_desde"?: string | null,"cancelada_en"?: string | null,"metodo"?: string,"negocio_id"?: string,"plan_id"?: string,"proveedor_id"?: string | null,"proximo_cobro"?: string | null,"solo_lectura_desde"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "suscripciones_negocio_id_fkey"
      columns: ["negocio_id"]
isOneToOne: true
      referencedRelation: "negocios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "suscripciones_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "planes"
      referencedColumns: ["id"]
    }
                  ]
                },"visitas": {
                  Row: {
                    "cliente_id": string,"detalle": string,"fecha": string,"id": string,"monto": number,"negocio_id": string,"ref": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cliente_id": string,"detalle"?: string,"fecha": string,"id"?: string,"monto"?: number,"negocio_id": string,"ref": string
                  }
                  Update: {
                    "cliente_id"?: string,"detalle"?: string,"fecha"?: string,"id"?: string,"monto"?: number,"negocio_id"?: string,"ref"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "visitas_cliente_id_negocio_id_fkey"
      columns: ["cliente_id","negocio_id"]
isOneToOne: false
      referencedRelation: "clientes"
      referencedColumns: ["id","negocio_id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "_aprobar_pago":
{ Args: { "p_pago": string }; Returns: undefined
                           },
"_exigir_deep":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"_guardar_respaldo":
{ Args: { "p_motivo": string,"p_negocio": string }; Returns: string
                           },
"_rechazar_pago":
{ Args: { "p_nota": string,"p_pago": string }; Returns: undefined
                           },
"_respaldo":
{ Args: { "p_negocio": string }; Returns: Json
                           },
"_restaurar":
{ Args: { "p_datos": Json,"p_negocio": string }; Returns: number
                           },
"_tablas_respaldo":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"aceptar_invitacion":
{ Args: { "p_token": string }; Returns: string
                           },
"anotar":
{ Args: { "accion": string,"detalle"?: Json,"n": string }; Returns: undefined
                           },
"array_reverse":
{ Args: { "a": unknown }; Returns: unknown
                           },
"avanzar_pedido":
{ Args: { "p_id": string }; Returns: string
                           },
"cambiar_estado_cita":
{ Args: { "p_estado": string,"p_id": string }; Returns: undefined
                           },
"cancelar_membresia":
{ Args: { "p_negocio": string }; Returns: undefined
                           },
"cancelar_pedido":
{ Args: { "p_id": string }; Returns: undefined
                           },
"canjear_premio":
{ Args: { "p_cliente": string }; Returns: undefined
                           },
"ciclo_membresias":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"crear_negocio":
{ Args: { "p_nombre": string,"p_telefono"?: string,"p_tipo": Database["public"]['Enums']["tipo_negocio"] }; Returns: string
                           },
"crear_pedido_publico":
{ Args: { "p_acepta": boolean,"p_lineas": Json,"p_nombre": string,"p_notas": string,"p_slug": string,"p_telefono": string }; Returns: {
              "id": string,"lineas": Json,"total": number
            }[]
                           },
"dar_acceso_soporte":
{ Args: { "p_horas": number,"p_negocio": string }; Returns: string
                           },
"dar_cupon":
{ Args: { "p_cliente": string,"p_descuento": number,"p_dias"?: number,"p_motivo": string }; Returns: {
              "codigo": string,"descuento": number,"vence": string
            }[]
                           },
"dar_cupones":
{ Args: { "p_clientes": (string)[],"p_descuento": number,"p_dias": number,"p_motivo": string }; Returns: {
              "cliente_id": string,"codigo": string,"vence": string
            }[]
                           },
"elegir_plan":
{ Args: { "p_negocio": string,"p_plan": string }; Returns: undefined
                           },
"encolar_campana":
{ Args: { "p_campana": string }; Returns: number
                           },
"es_deep":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"es_dueno":
{ Args: { "n": string }; Returns: boolean
                           },
"es_miembro":
{ Args: { "n": string }; Returns: boolean
                           },
"exportar_respaldo":
{ Args: { "p_negocio": string }; Returns: Json
                           },
"guardar_horario":
{ Args: { "p_filas": Json,"p_negocio": string }; Returns: undefined
                           },
"guardar_respaldo":
{ Args: { "p_negocio": string }; Returns: string
                           },
"negocio_escribible":
{ Args: { "n": string }; Returns: boolean
                           },
"pago_de_pasarela":
{ Args: { "p_aprobado": boolean,"p_evento": string,"p_monto": number,"p_negocio": string,"p_referencia": string }; Returns: string
                           },
"quitar_acceso_soporte":
{ Args: { "p_negocio": string }; Returns: undefined
                           },
"registrar_factura":
{ Args: { "p_archivo": string,"p_datos": Json,"p_en_caja": boolean,"p_lineas": Json,"p_negocio": string,"p_origen": string }; Returns: string
                           },
"reportar_pago":
{ Args: { "p_negocio": string,"p_referencia": string }; Returns: string
                           },
"reprogramar_cita":
{ Args: { "p_fecha": string,"p_hora": string,"p_id": string }; Returns: undefined
                           },
"reservar_cita_publica":
{ Args: { "p_acepta": boolean,"p_fecha": string,"p_hora": string,"p_nombre": string,"p_notas"?: string,"p_servicio": string,"p_slug": string,"p_telefono": string }; Returns: string
                           },
"respaldos_diarios":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"restaurar_guardado":
{ Args: { "p_respaldo": string }; Returns: number
                           },
"restaurar_respaldo":
{ Args: { "p_datos": Json,"p_negocio": string }; Returns: number
                           },
"soporte_aprobar_pago":
{ Args: { "p_pago": string }; Returns: undefined
                           },
"soporte_borrar_negocio":
{ Args: { "p_negocio": string }; Returns: undefined
                           },
"soporte_extender_piloto":
{ Args: { "p_dias": number,"p_negocio": string }; Returns: string
                           },
"soporte_negocio":
{ Args: { "p_negocio": string }; Returns: Json
                           },
"soporte_negocios":
{ Args: Record<PropertyKey, never>; Returns: {
              "acceso_hasta": string,"borrar_desde": string,"citas": number,"creado_en": string,"dias_activos": number,"estado": Database["public"]['Enums']["estado_membresia"],"facturas": number,"id": string,"movimientos": number,"nombre": string,"pago_en_revision": boolean,"pedidos": number,"personas": number,"piloto_hasta": string,"plan": string,"proximo_cobro": string,"slug": string,"telefono": string,"tipo": Database["public"]['Enums']["tipo_negocio"]
            }[]
                           },
"soporte_pagos_pendientes":
{ Args: Record<PropertyKey, never>; Returns: {
              "creado_en": string,"id": string,"monto": number,"negocio": string,"negocio_id": string,"referencia": string,"slug": string
            }[]
                           },
"soporte_puede":
{ Args: { "n": string }; Returns: boolean
                           },
"soporte_rechazar_pago":
{ Args: { "p_nota": string,"p_pago": string }; Returns: undefined
                           },
"soy_deep":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"usar_cupon":
{ Args: { "p_codigo": string,"p_negocio": string }; Returns: {
              "cliente": string,"descuento": number,"motivo": string
            }[]
                           },
"ver_agenda":
{ Args: { "p_dias"?: number,"p_slug": string }; Returns: {
              "abierto": boolean,"ahora": string,"horario": Json,"hoy": string,"negocio": string,"ocupado": Json,"servicios": Json,"telefono": string,"tipo": Database["public"]['Enums']["tipo_negocio"]
            }[]
                           },
"ver_catalogo":
{ Args: { "p_slug": string }; Returns: {
              "abierto": boolean,"articulos": Json,"negocio": string,"telefono": string,"tipo": Database["public"]['Enums']["tipo_negocio"]
            }[]
                           },
"ver_invitacion":
{ Args: { "p_token": string }; Returns: {
              "estado": string,"negocio": string,"nombre": string,"rol": Database["public"]['Enums']["rol_miembro"]
            }[]
                           }
          }
          Enums: {
            "estado_membresia": "piloto"|"activa"|"atrasada"|"solo_lectura"|"cancelada","rol_miembro": "dueno"|"empleado","tipo_negocio": "soda"|"pulperia"|"salon"|"ferreteria"|"panaderia"|"servicios"|"otro"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "estado_membresia": ["piloto", "activa", "atrasada", "solo_lectura", "cancelada"],"rol_miembro": ["dueno", "empleado"],"tipo_negocio": ["soda", "pulperia", "salon", "ferreteria", "panaderia", "servicios", "otro"]
          }
        }
} as const
