function Table(t)
  local n = #t.colspecs
  local widths
  if n == 4 then
    widths = { 0.14, 0.30, 0.44, 0.12 }
  elseif n == 3 then
    widths = { 0.22, 0.30, 0.48 }
  else
    return t
  end
  for i = 1, n do
    t.colspecs[i] = { t.colspecs[i][1], widths[i] }
  end
  return t
end
