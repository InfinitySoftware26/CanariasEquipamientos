SELECT jsonb_build_object(
  'postgresMajorVersion',
  current_setting('server_version_num')::integer / 10000,
  'searchPath',
  to_jsonb(array_remove(current_schemas(false), current_user::text)),
  'schemas',
  (
    SELECT COALESCE(jsonb_agg(nspname ORDER BY nspname), '[]'::jsonb)
    FROM pg_catalog.pg_namespace
    WHERE nspname !~ '^pg_' AND nspname <> 'information_schema'
  ),
  'extensions',
  (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object('name', e.extname, 'schema', n.nspname)
        ORDER BY e.extname
      ),
      '[]'::jsonb
    )
    FROM pg_catalog.pg_extension e
    JOIN pg_catalog.pg_namespace n ON n.oid = e.extnamespace
    WHERE n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'
  ),
  'relations',
  (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'schema', n.nspname,
          'name', c.relname,
          'kind', c.relkind::text,
          'persistence', c.relpersistence::text,
          'isPartition', c.relispartition,
          'rowSecurity', c.relrowsecurity,
          'forceRowSecurity', c.relforcerowsecurity,
          'options', c.reloptions,
          'viewDefinition',
          CASE
            WHEN c.relkind IN ('v', 'm') THEN pg_catalog.pg_get_viewdef(c.oid, true)
            ELSE NULL
          END
        )
        ORDER BY n.nspname, c.relname
      ),
      '[]'::jsonb
    )
    FROM pg_catalog.pg_class c
    JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname !~ '^pg_'
      AND n.nspname <> 'information_schema'
      AND c.relkind IN ('r', 'p', 'v', 'm', 'f', 'S')
  ),
  'columns',
  (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'schema', n.nspname,
          'table', c.relname,
          'ordinal', a.attnum,
          'name', a.attname,
          'type', pg_catalog.format_type(a.atttypid, a.atttypmod),
          'nullable', NOT a.attnotnull,
          'default', pg_catalog.pg_get_expr(d.adbin, d.adrelid, true),
          'identity', a.attidentity::text,
          'generated', a.attgenerated::text,
          'collationSchema', cn.nspname,
          'collation', coll.collname
        )
        ORDER BY n.nspname, c.relname, a.attnum
      ),
      '[]'::jsonb
    )
    FROM pg_catalog.pg_attribute a
    JOIN pg_catalog.pg_class c ON c.oid = a.attrelid
    JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
    LEFT JOIN pg_catalog.pg_attrdef d
      ON d.adrelid = a.attrelid AND d.adnum = a.attnum
    LEFT JOIN pg_catalog.pg_collation coll ON coll.oid = a.attcollation
    LEFT JOIN pg_catalog.pg_namespace cn ON cn.oid = coll.collnamespace
    WHERE n.nspname !~ '^pg_'
      AND n.nspname <> 'information_schema'
      AND c.relkind IN ('r', 'p', 'f')
      AND a.attnum > 0
      AND NOT a.attisdropped
  ),
  'enumTypes',
  (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'schema', n.nspname,
          'name', t.typname,
          'labels', labels.values
        )
        ORDER BY n.nspname, t.typname
      ),
      '[]'::jsonb
    )
    FROM pg_catalog.pg_type t
    JOIN pg_catalog.pg_namespace n ON n.oid = t.typnamespace
    CROSS JOIN LATERAL (
      SELECT COALESCE(
        jsonb_agg(e.enumlabel ORDER BY e.enumsortorder),
        '[]'::jsonb
      ) AS values
      FROM pg_catalog.pg_enum e
      WHERE e.enumtypid = t.oid
    ) labels
    WHERE n.nspname !~ '^pg_'
      AND n.nspname <> 'information_schema'
      AND t.typtype = 'e'
  ),
  'otherTypes',
  (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'schema', n.nspname,
          'name', t.typname,
          'kind', t.typtype::text,
          'baseType', pg_catalog.format_type(t.typbasetype, NULL)
        )
        ORDER BY n.nspname, t.typname
      ),
      '[]'::jsonb
    )
    FROM pg_catalog.pg_type t
    JOIN pg_catalog.pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname !~ '^pg_'
      AND n.nspname <> 'information_schema'
      AND t.typtype IN ('b', 'd', 'r')
      AND t.typelem = 0
  ),
  'sequences',
  (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'schema', n.nspname,
          'name', c.relname,
          'dataType', pg_catalog.format_type(s.seqtypid, NULL),
          'start', s.seqstart,
          'increment', s.seqincrement,
          'minimum', s.seqmin,
          'maximum', s.seqmax,
          'cache', s.seqcache,
          'cycle', s.seqcycle,
          'ownedBySchema', owner_n.nspname,
          'ownedByTable', owner_c.relname,
          'ownedByColumn', owner_a.attname
        )
        ORDER BY n.nspname, c.relname
      ),
      '[]'::jsonb
    )
    FROM pg_catalog.pg_class c
    JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_catalog.pg_sequence s ON s.seqrelid = c.oid
    LEFT JOIN pg_catalog.pg_depend dep
      ON dep.classid = 'pg_catalog.pg_class'::regclass
      AND dep.objid = c.oid
      AND dep.refclassid = 'pg_catalog.pg_class'::regclass
      AND dep.deptype IN ('a', 'i')
    LEFT JOIN pg_catalog.pg_class owner_c ON owner_c.oid = dep.refobjid
    LEFT JOIN pg_catalog.pg_namespace owner_n ON owner_n.oid = owner_c.relnamespace
    LEFT JOIN pg_catalog.pg_attribute owner_a
      ON owner_a.attrelid = dep.refobjid AND owner_a.attnum = dep.refobjsubid
    WHERE c.relkind = 'S'
      AND n.nspname !~ '^pg_'
      AND n.nspname <> 'information_schema'
  ),
  'constraints',
  (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'schema', COALESCE(rel_n.nspname, type_n.nspname),
          'relation', rel.relname,
          'typeName', typ.typname,
          'name', con.conname,
          'kind', con.contype::text,
          'definition', pg_catalog.pg_get_constraintdef(con.oid, true),
          'deferrable', con.condeferrable,
          'deferred', con.condeferred,
          'validated', con.convalidated,
          'noInherit', con.connoinherit
        )
        ORDER BY COALESCE(rel_n.nspname, type_n.nspname),
          COALESCE(rel.relname, typ.typname),
          con.conname
      ),
      '[]'::jsonb
    )
    FROM pg_catalog.pg_constraint con
    LEFT JOIN pg_catalog.pg_class rel ON rel.oid = con.conrelid
    LEFT JOIN pg_catalog.pg_namespace rel_n ON rel_n.oid = rel.relnamespace
    LEFT JOIN pg_catalog.pg_type typ ON typ.oid = con.contypid
    LEFT JOIN pg_catalog.pg_namespace type_n ON type_n.oid = typ.typnamespace
    WHERE COALESCE(rel_n.nspname, type_n.nspname) !~ '^pg_'
      AND COALESCE(rel_n.nspname, type_n.nspname) <> 'information_schema'
      AND (con.conrelid <> 0 OR con.contypid <> 0)
  ),
  'indexes',
  (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'schema', n.nspname,
          'table', tbl.relname,
          'name', idx.relname,
          'definition', pg_catalog.pg_get_indexdef(i.indexrelid, 0, true),
          'unique', i.indisunique,
          'primary', i.indisprimary,
          'valid', i.indisvalid,
          'ready', i.indisready,
          'nullsNotDistinct', i.indnullsnotdistinct
        )
        ORDER BY n.nspname, tbl.relname, idx.relname
      ),
      '[]'::jsonb
    )
    FROM pg_catalog.pg_index i
    JOIN pg_catalog.pg_class tbl ON tbl.oid = i.indrelid
    JOIN pg_catalog.pg_namespace n ON n.oid = tbl.relnamespace
    JOIN pg_catalog.pg_class idx ON idx.oid = i.indexrelid
    WHERE n.nspname !~ '^pg_'
      AND n.nspname <> 'information_schema'
  ),
  'functions',
  (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'schema', n.nspname,
          'name', p.proname,
          'arguments', pg_catalog.pg_get_function_identity_arguments(p.oid),
          'result', pg_catalog.pg_get_function_result(p.oid),
          'kind', p.prokind::text,
          'language', l.lanname,
          'volatility', p.provolatile::text,
          'strict', p.proisstrict,
          'securityDefiner', p.prosecdef,
          'parallel', p.proparallel::text,
          'settings', p.proconfig,
          'definition',
          CASE
            WHEN n.nspname = 'public' THEN pg_catalog.pg_get_functiondef(p.oid)
            ELSE NULL
          END
        )
        ORDER BY n.nspname, p.proname,
          pg_catalog.pg_get_function_identity_arguments(p.oid)
      ),
      '[]'::jsonb
    )
    FROM pg_catalog.pg_proc p
    JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
    JOIN pg_catalog.pg_language l ON l.oid = p.prolang
    WHERE n.nspname = 'public'
      OR (
        n.nspname = 'extensions'
        AND (
          p.proname = 'uuid_generate_v4'
          OR NOT EXISTS (
            SELECT 1
            FROM pg_catalog.pg_depend dep
            WHERE dep.classid = 'pg_catalog.pg_proc'::regclass
              AND dep.objid = p.oid
              AND dep.refclassid = 'pg_catalog.pg_extension'::regclass
              AND dep.deptype = 'e'
          )
        )
      )
  ),
  'requiredUuidFunctions',
  jsonb_build_object(
    'extensions.uuid_generate_v4',
    EXISTS (
      SELECT 1
      FROM pg_catalog.pg_proc p
      JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'extensions'
        AND p.proname = 'uuid_generate_v4'
        AND pg_catalog.pg_get_function_identity_arguments(p.oid) = ''
        AND pg_catalog.pg_get_function_result(p.oid) = 'uuid'
    ),
    'pg_catalog.gen_random_uuid',
    EXISTS (
      SELECT 1
      FROM pg_catalog.pg_proc p
      JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'pg_catalog'
        AND p.proname = 'gen_random_uuid'
        AND pg_catalog.pg_get_function_identity_arguments(p.oid) = ''
        AND pg_catalog.pg_get_function_result(p.oid) = 'uuid'
    )
  ),
  'triggers',
  (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'schema', n.nspname,
          'table', c.relname,
          'name', t.tgname,
          'enabled', t.tgenabled::text,
          'definition', pg_catalog.pg_get_triggerdef(t.oid, true)
        )
        ORDER BY n.nspname, c.relname, t.tgname
      ),
      '[]'::jsonb
    )
    FROM pg_catalog.pg_trigger t
    JOIN pg_catalog.pg_class c ON c.oid = t.tgrelid
    JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
    WHERE NOT t.tgisinternal
      AND n.nspname !~ '^pg_'
      AND n.nspname <> 'information_schema'
  ),
  'rules',
  (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'schema', n.nspname,
          'table', c.relname,
          'name', r.rulename,
          'definition', pg_catalog.pg_get_ruledef(r.oid, true)
        )
        ORDER BY n.nspname, c.relname, r.rulename
      ),
      '[]'::jsonb
    )
    FROM pg_catalog.pg_rewrite r
    JOIN pg_catalog.pg_class c ON c.oid = r.ev_class
    JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
    WHERE r.rulename <> '_RETURN'
      AND n.nspname !~ '^pg_'
      AND n.nspname <> 'information_schema'
  ),
  'policies',
  (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'schema', schemaname,
          'table', tablename,
          'name', policyname,
          'command', cmd,
          'permissive', permissive,
          'roles', roles,
          'using', qual,
          'check', with_check
        )
        ORDER BY schemaname, tablename, policyname
      ),
      '[]'::jsonb
    )
    FROM pg_catalog.pg_policies
    WHERE schemaname !~ '^pg_'
      AND schemaname <> 'information_schema'
  ),
  'schemaPrivileges',
  (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'schema', n.nspname,
          'grants', grants.items
        )
        ORDER BY n.nspname
      ),
      '[]'::jsonb
    )
    FROM pg_catalog.pg_namespace n
    CROSS JOIN LATERAL (
      SELECT COALESCE(
        jsonb_agg(
          jsonb_build_object(
            'grantee',
            CASE WHEN acl.grantee = 0 THEN 'PUBLIC' ELSE roles.rolname END,
            'privilege', acl.privilege_type,
            'grantable', acl.is_grantable
          )
          ORDER BY
            CASE WHEN acl.grantee = 0 THEN 'PUBLIC' ELSE roles.rolname END,
            acl.privilege_type
        ),
        '[]'::jsonb
      ) AS items
      FROM pg_catalog.aclexplode(
        COALESCE(n.nspacl, pg_catalog.acldefault('n', n.nspowner))
      ) acl
      LEFT JOIN pg_catalog.pg_roles roles ON roles.oid = acl.grantee
      WHERE acl.grantee = 0 OR acl.grantee <> n.nspowner
    ) grants
    WHERE n.nspname !~ '^pg_'
      AND n.nspname <> 'information_schema'
  )
) AS snapshot;
